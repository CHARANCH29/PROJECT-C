import crypto from 'node:crypto';
import express from 'express';
import { env } from './config/env';
import { getPool, initDatabase, isDatabaseConnected } from './db/pool';
import { executeFoundationEngine } from './layers/engine';
import { buildDualPhasePrompt, DEFAULT_JSON_RULESET, resolveRuleset, RulesetError, SANITIZE_AUDIT_RULESET } from './layers/orchestrator';
import { sanitizeAndValidate, validateJsonSchemaDefinition } from './layers/sanitizer';
import {
  AuthenticatedRequest,
  extractBearerOrHeaderKey,
  generateClientApiKey,
  requireAdminAuth,
  requireClientAuth,
  resolveClientFromRequest,
} from './middleware/auth';
import { ChatTurn, EngineName, OrchestrateRequest, OrchestrateResponse } from './types';
import { renderChatPage } from './ui/chatPage';

const MAX_RETRIES = 1;

export function createApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-api-key, x-admin-key, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'project-c-middleware',
      databaseConnected: isDatabaseConnected(),
      engines: {
        gemini: env.geminiApiKey ? 'live' : 'dry-run',
      },
    });
  });

  app.post('/v1/clients', requireAdminAuth, async (req, res) => {
    if (!isDatabaseConnected()) {
      res.status(503).json({ error: 'Database not connected. Set DATABASE_URL first.' });
      return;
    }

    const companyName = typeof req.body?.companyName === 'string' ? req.body.companyName.trim() : '';
    if (!companyName) {
      res.status(400).json({ error: 'companyName is required' });
      return;
    }

    const { rawKey, prefix, hash } = generateClientApiKey();
    const pool = getPool();
    const result = await pool?.query(
      `INSERT INTO client_registry (company_name, api_key_prefix, api_key_hash)
       VALUES ($1, $2, $3)
       RETURNING client_id, company_name, api_key_prefix, created_at`,
      [companyName, prefix, hash]
    );

    const row = result?.rows[0];
    res.status(201).json({
      clientId: row.client_id,
      companyName: row.company_name,
      apiKeyPrefix: row.api_key_prefix,
      apiKey: rawKey,
      createdAt: row.created_at,
    });
  });

  app.post('/v1/schemas', requireClientAuth, async (req: AuthenticatedRequest, res) => {
    const client = req.client!;
    const useCaseName = typeof req.body?.useCaseName === 'string' ? req.body.useCaseName.trim() : '';
    const jsonRuleset = req.body?.jsonRuleset;

    if (!useCaseName) {
      res.status(400).json({ error: 'useCaseName is required' });
      return;
    }

    const schemaCheck = validateJsonSchemaDefinition(jsonRuleset);
    if (!schemaCheck.valid) {
      res.status(400).json({ error: 'Invalid JSON Schema ruleset', detail: schemaCheck.error });
      return;
    }

    const pool = getPool()!;
    const dbClient = await pool.connect();
    try {
      await dbClient.query('BEGIN');

      const versionRes = await dbClient.query(
        'SELECT COALESCE(MAX(version), 0) AS max_version FROM schema_registry WHERE client_id = $1 AND use_case_name = $2',
        [client.clientId, useCaseName]
      );
      const nextVersion = Number(versionRes.rows[0].max_version) + 1;

      await dbClient.query(
        'UPDATE schema_registry SET is_active = FALSE WHERE client_id = $1 AND use_case_name = $2 AND is_active = TRUE',
        [client.clientId, useCaseName]
      );

      const insertRes = await dbClient.query(
        `INSERT INTO schema_registry (client_id, use_case_name, version, json_ruleset, supported_engines, is_active)
         VALUES ($1, $2, $3, $4, $5, TRUE)
         RETURNING schema_id, client_id, use_case_name, version, json_ruleset, supported_engines, is_active, created_at`,
        [client.clientId, useCaseName, nextVersion, jsonRuleset, ['gemini']]
      );

      await dbClient.query('COMMIT');
      res.status(201).json({ schema: insertRes.rows[0] });
    } catch (err) {
      await dbClient.query('ROLLBACK');
      res.status(500).json({ error: 'Failed to register schema', detail: (err as Error).message });
    } finally {
      dbClient.release();
    }
  });

  app.get('/v1/telemetry', requireClientAuth, async (req: AuthenticatedRequest, res) => {
    const pool = getPool();
    const result = await pool?.query(
      `SELECT log_id, schema_id, thread_id, selected_engine, tokens_used, drift_detected, recovery_success, retry_count, latency_ms, status, created_at
       FROM audit_telemetry
       WHERE client_id = $1
       ORDER BY created_at DESC
       LIMIT 50`,
      [req.client!.clientId]
    );
    res.json({ logs: result?.rows || [] });
  });

  app.get('/v1/default-schema', (_req, res) => {
    res.json({ ruleset: DEFAULT_JSON_RULESET });
  });

  app.get('/v1/schemas', requireClientAuth, async (req: AuthenticatedRequest, res) => {
    const pool = getPool();
    const result = await pool?.query(
      `SELECT schema_id, client_id, use_case_name, version, json_ruleset, supported_engines, is_active, created_at
       FROM schema_registry
       WHERE client_id = $1 AND is_active = TRUE
       ORDER BY created_at DESC
       LIMIT 50`,
      [req.client!.clientId]
    );
    res.json({ schemas: result?.rows || [] });
  });

  app.get('/v1/threads/:threadId', async (req, res) => {
    const threadId = typeof req.params.threadId === 'string' ? req.params.threadId.trim() : '';
    if (!threadId) {
      res.status(400).json({ error: 'threadId is required' });
      return;
    }

    const providedKey = extractBearerOrHeaderKey(req, 'x-api-key');
    let authenticatedClientId: string | null = null;
    if (providedKey) {
      if (!isDatabaseConnected()) {
        res.status(503).json({ error: 'Database not connected. Cannot validate client API key.' });
        return;
      }
      const client = await resolveClientFromRequest(req);
      if (!client) {
        res.status(401).json({ error: 'Invalid client API key' });
        return;
      }
      authenticatedClientId = client.clientId;
    }

    if (!isDatabaseConnected()) {
      res.json({ ok: true, threadId, turns: [], turnCount: 0, persisted: false });
      return;
    }

    const pool = getPool();
    const rowRes = await pool?.query(
      `SELECT last_clean_context, updated_at
       FROM thread_registry
       WHERE thread_id = $1 AND client_id IS NOT DISTINCT FROM $2
       LIMIT 1`,
      [threadId, authenticatedClientId]
    );

    const turns: ChatTurn[] = Array.isArray(rowRes?.rows[0]?.last_clean_context)
      ? (rowRes.rows[0].last_clean_context as ChatTurn[])
      : [];

    res.json({
      ok: true,
      threadId,
      turns,
      turnCount: turns.length,
      persisted: true,
      updatedAt: rowRes?.rows[0]?.updated_at || null,
    });
  });

  app.delete('/v1/threads/:threadId', async (req, res) => {
    const threadId = typeof req.params.threadId === 'string' ? req.params.threadId.trim() : '';
    if (!threadId) {
      res.status(400).json({ error: 'threadId is required' });
      return;
    }

    const providedKey = extractBearerOrHeaderKey(req, 'x-api-key');
    let authenticatedClientId: string | null = null;
    if (providedKey) {
      if (!isDatabaseConnected()) {
        res.status(503).json({ error: 'Database not connected. Cannot validate client API key.' });
        return;
      }
      const client = await resolveClientFromRequest(req);
      if (!client) {
        res.status(401).json({ error: 'Invalid client API key' });
        return;
      }
      authenticatedClientId = client.clientId;
    }

    if (isDatabaseConnected()) {
      const pool = getPool();
      await pool?.query(
        `DELETE FROM thread_registry
         WHERE thread_id = $1 AND (client_id IS NOT DISTINCT FROM $2 OR client_id IS NULL)`,
        [threadId, authenticatedClientId]
      );
      await pool?.query(
        `DELETE FROM audit_telemetry
         WHERE thread_id = $1 AND (client_id IS NOT DISTINCT FROM $2 OR client_id IS NULL)`,
        [threadId, authenticatedClientId]
      );
    }

    res.json({ ok: true, deleted: true, threadId });
  });

  app.post('/v1/threads/sync', async (req, res) => {
    const threadId = typeof req.body?.threadId === 'string' ? req.body.threadId.trim() : '';
    const rawTurns = Array.isArray(req.body?.turns) ? req.body.turns : [];

    if (!threadId) {
      res.status(400).json({ error: 'threadId is required' });
      return;
    }

    const turns: ChatTurn[] = rawTurns
      .filter((t: unknown): t is ChatTurn =>
        Boolean(t && typeof t === 'object' && ('role' in t) && ('text' in t) &&
          ((t as ChatTurn).role === 'user' || (t as ChatTurn).role === 'assistant') &&
          typeof (t as ChatTurn).text === 'string' && (t as ChatTurn).text.trim().length > 0)
      )
      .slice(-40);

    const providedKey = extractBearerOrHeaderKey(req, 'x-api-key');
    let authenticatedClientId: string | null = null;
    if (providedKey) {
      if (!isDatabaseConnected()) {
        res.status(503).json({ error: 'Database not connected. Cannot validate client API key.' });
        return;
      }
      const client = await resolveClientFromRequest(req);
      if (!client) {
        res.status(401).json({ error: 'Invalid client API key' });
        return;
      }
      authenticatedClientId = client.clientId;
    }

    if (isDatabaseConnected()) {
      const pool = getPool();
      const existingRes = await pool?.query(
        `SELECT last_clean_context FROM thread_registry
         WHERE thread_id = $1 AND client_id IS NOT DISTINCT FROM $2
         LIMIT 1`,
        [threadId, authenticatedClientId]
      );
      const existingTurns: ChatTurn[] = Array.isArray(existingRes?.rows[0]?.last_clean_context)
        ? (existingRes.rows[0].last_clean_context as ChatTurn[])
        : [];

      // If Gemini virtualized/unmounted older turns at the top, keep the earlier prefix.
      let mergedTurns = turns;
      if (existingTurns.length > 0 && turns.length > 0) {
        const firstNew = turns[0];
        const overlapIdx = existingTurns.findIndex(
          (t) => t.role === firstNew.role && t.text === firstNew.text
        );
        if (overlapIdx > 0) {
          mergedTurns = [...existingTurns.slice(0, overlapIdx), ...turns].slice(-60);
        }
      }

      await pool?.query(
        `INSERT INTO thread_registry (thread_id, client_id, locked_engine, last_clean_context, updated_at)
         VALUES ($1, $2, 'gemini', $3, NOW())
         ON CONFLICT (thread_id) DO UPDATE
           SET last_clean_context = EXCLUDED.last_clean_context,
               updated_at = NOW()
         WHERE thread_registry.client_id IS NOT DISTINCT FROM EXCLUDED.client_id`,
        [threadId, authenticatedClientId, JSON.stringify(mergedTurns)]
      );
    }

    res.json({ ok: true, threadId, turnCount: turns.length, persisted: isDatabaseConnected() });
  });

  app.post('/v1/sanitize', async (req, res) => {
    const startedAt = Date.now();
    const rawText = typeof req.body?.rawText === 'string' ? req.body.rawText : '';
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt : '';
    const schemaId = typeof req.body?.schemaId === 'string' ? req.body.schemaId : undefined;
    const jsonRuleset = req.body?.jsonRuleset as Record<string, unknown> | undefined;
    const threadId = typeof req.body?.threadId === 'string' && req.body.threadId ? req.body.threadId : crypto.randomUUID();
    const includeComparison = Boolean(req.body?.includeComparison);
    let history: ChatTurn[] = Array.isArray(req.body?.history) ? req.body.history : [];

    if (!rawText.trim()) {
      res.status(400).json({ error: 'rawText is required' });
      return;
    }
    if (schemaId && jsonRuleset) {
      res.status(400).json({ error: 'Provide either schemaId or jsonRuleset, not both' });
      return;
    }

    const providedKey = extractBearerOrHeaderKey(req, 'x-api-key');
    let authenticatedClientId: string | undefined;
    if (providedKey) {
      if (!isDatabaseConnected()) {
        res.status(503).json({ error: 'Database not connected. Cannot validate client API key.' });
        return;
      }
      const client = await resolveClientFromRequest(req);
      if (!client) {
        res.status(401).json({ error: 'Invalid client API key' });
        return;
      }
      authenticatedClientId = client.clientId;
    } else if (env.requireClientAuth) {
      res.status(401).json({ error: 'Client API key is required' });
      return;
    }

    if (jsonRuleset) {
      const inlineCheck = validateJsonSchemaDefinition(jsonRuleset);
      if (!inlineCheck.valid) {
        res.status(400).json({ error: 'Invalid inline jsonRuleset', detail: inlineCheck.error });
        return;
      }
    }

    let ruleset: Record<string, unknown>;
    const usingAuditDefault = !schemaId && !jsonRuleset;
    try {
      ruleset = usingAuditDefault
        ? SANITIZE_AUDIT_RULESET
        : await resolveRuleset(schemaId, jsonRuleset, authenticatedClientId);
    } catch (err) {
      if (err instanceof RulesetError) {
        res.status(err.statusCode).json({ error: err.message });
        return;
      }
      throw err;
    }

    if (history.length === 0 && isDatabaseConnected()) {
      const pool = getPool();
      const threadRow = await pool?.query(
        `SELECT last_clean_context FROM thread_registry
         WHERE thread_id = $1 AND client_id IS NOT DISTINCT FROM $2
         LIMIT 1`,
        [threadId, authenticatedClientId || null]
      );
      if (Array.isArray(threadRow?.rows[0]?.last_clean_context)) {
        history = threadRow.rows[0].last_clean_context as ChatTurn[];
      }
    }

    let sanitized = sanitizeAndValidate(rawText, ruleset);
    let totalTokens = 0;
    let retryCount = 0;
    let mode: 'live' | 'dry-run' = 'live';
    let finalRawText = rawText;

    try {
      if (!sanitized.recoverySuccess) {
        const auditInstruction = usingAuditDefault
          ? [
              'Audit the latest draft Gemini response below using the full conversation history and the user prompt.',
              '1. Write a thorough, clear, accurate Markdown answer in "answer" that fixes any errors, gaps, or unclear explanations (matching Gemini quality).',
              '2. Provide 2-4 concise takeaways in "key_points".',
              '3. Estimate "original_accuracy" (0-100) for the draft Gemini response and "fixed_accuracy" (0-100) for your audited answer.',
              '4. List 1-4 concise items in "changes_made" explaining exactly what was fixed or improved.',
              prompt ? `Latest User Prompt:\n${prompt}` : '',
              `Original Gemini Response:\n${rawText}`,
            ].filter(Boolean).join('\n\n')
          : [
              'Audit the latest draft Gemini response below using the full conversation history and the user prompt.',
              'Fix any factual, logical, or incomplete parts and write a thorough, clear, well-structured answer matching the JSON Schema.',
              prompt ? `Latest User Prompt:\n${prompt}` : '',
              `Original Gemini Response:\n${rawText}`,
            ].filter(Boolean).join('\n\n');

        const repairPrompt = buildDualPhasePrompt(
          auditInstruction,
          ruleset,
          sanitized.validationErrors,
          history
        );
        const repairRes = await executeFoundationEngine('gemini', repairPrompt, prompt || rawText);
        mode = repairRes.mode;
        totalTokens += repairRes.tokensUsed;
        retryCount = 1;
        finalRawText = repairRes.rawText;
        sanitized = sanitizeAndValidate(finalRawText, ruleset);
        if (sanitized.recoverySuccess) {
          sanitized = { ...sanitized, driftDetected: true };
        }
      }

      const latencyMs = Date.now() - startedAt;

      if (isDatabaseConnected()) {
        const pool = getPool();
        await pool?.query(
          `INSERT INTO audit_telemetry
            (client_id, schema_id, thread_id, selected_engine, tokens_used, drift_detected, recovery_success, retry_count, latency_ms, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
          [
            authenticatedClientId || null,
            schemaId || null,
            threadId,
            'gemini',
            totalTokens,
            sanitized.driftDetected,
            sanitized.recoverySuccess,
            retryCount,
            latencyMs,
            sanitized.recoverySuccess ? 'ok' : 'validation_failed',
          ]
        );

        if (sanitized.recoverySuccess) {
          const cleanAssistantText =
            sanitized.cleanJson &&
            typeof sanitized.cleanJson === 'object' &&
            'answer' in sanitized.cleanJson &&
            typeof (sanitized.cleanJson as { answer?: unknown }).answer === 'string'
              ? (sanitized.cleanJson as { answer: string }).answer
              : JSON.stringify(sanitized.cleanJson);

          const baseHistory = history.slice(0, -1);
          const updatedHistory: ChatTurn[] = [
            ...baseHistory,
            ...(prompt ? [{ role: 'user' as const, text: prompt }] : []),
            { role: 'assistant' as const, text: cleanAssistantText },
          ].slice(-40);

          await pool?.query(
            `INSERT INTO thread_registry (thread_id, client_id, locked_engine, last_clean_context, updated_at)
             VALUES ($1, $2, 'gemini', $3, NOW())
             ON CONFLICT (thread_id) DO UPDATE
               SET last_clean_context = EXCLUDED.last_clean_context,
                   updated_at = NOW()
             WHERE thread_registry.client_id IS NOT DISTINCT FROM EXCLUDED.client_id`,
            [threadId, authenticatedClientId || null, JSON.stringify(updatedHistory)]
          );
        }
      }

      if (!sanitized.recoverySuccess) {
        res.status(422).json({
          error: 'Schema validation failed after self-healing repair',
          validationErrors: sanitized.validationErrors,
          threadId,
        });
        return;
      }

      const payload: OrchestrateResponse = {
        engine: 'gemini',
        threadId,
        mode,
        data: sanitized.cleanJson,
        telemetry: {
          tokensUsed: totalTokens,
          driftDetected: sanitized.driftDetected,
          recoverySuccess: sanitized.recoverySuccess,
          retryCount,
          latencyMs,
        },
      };

      if (includeComparison) {
        const cleanObj = sanitized.cleanJson && typeof sanitized.cleanJson === 'object'
          ? (sanitized.cleanJson as Record<string, unknown>)
          : {};
        payload.comparison = {
          normalModelOutput: rawText,
          rawModelOutput: finalRawText,
          sanitizedPayload: sanitized.cleanJson,
          originalAccuracy: typeof cleanObj.original_accuracy === 'number' ? cleanObj.original_accuracy : undefined,
          fixedAccuracy: typeof cleanObj.fixed_accuracy === 'number' ? cleanObj.fixed_accuracy : undefined,
          changesMade: Array.isArray(cleanObj.changes_made) ? cleanObj.changes_made.map(String) : undefined,
        };
      }

      res.json(payload);
    } catch (err) {
      res.status(502).json({
        error: 'Sanitize repair failed',
        detail: (err as Error).message,
      });
    }
  });

  app.get('/', (_req, res) => {
    res.type('html').send(renderChatPage());
  });

  app.post('/v1/orchestrate', async (req, res) => {
    const startedAt = Date.now();
    const body = (req.body || {}) as OrchestrateRequest;

    if (!body.prompt || typeof body.prompt !== 'string') {
      res.status(400).json({ error: 'prompt is required' });
      return;
    }

    const providedKey = extractBearerOrHeaderKey(req, 'x-api-key');
    let authenticatedClientId: string | undefined;

    if (providedKey) {
      if (!isDatabaseConnected()) {
        res.status(503).json({ error: 'Database not connected. Cannot validate client API key.' });
        return;
      }
      const client = await resolveClientFromRequest(req);
      if (!client) {
        res.status(401).json({ error: 'Invalid client API key' });
        return;
      }
      authenticatedClientId = client.clientId;
    } else if (env.requireClientAuth) {
      res.status(401).json({ error: 'Client API key is required' });
      return;
    }

    if (body.schemaId && body.jsonRuleset) {
      res.status(400).json({ error: 'Provide either schemaId or jsonRuleset, not both' });
      return;
    }

    if (body.jsonRuleset) {
      const inlineCheck = validateJsonSchemaDefinition(body.jsonRuleset);
      if (!inlineCheck.valid) {
        res.status(400).json({ error: 'Invalid inline jsonRuleset', detail: inlineCheck.error });
        return;
      }
    }

    let ruleset: Record<string, unknown>;
    try {
      ruleset = await resolveRuleset(body.schemaId, body.jsonRuleset, authenticatedClientId);
    } catch (err) {
      if (err instanceof RulesetError) {
        res.status(err.statusCode).json({ error: err.message });
        return;
      }
      throw err;
    }

    const engine: EngineName = 'gemini';
    const threadId = body.threadId || crypto.randomUUID();
    let history: ChatTurn[] = Array.isArray(body.history) ? body.history : [];

    if (history.length === 0 && authenticatedClientId && isDatabaseConnected()) {
      const pool = getPool();
      const threadRow = await pool?.query(
        'SELECT last_clean_context FROM thread_registry WHERE thread_id = $1 AND client_id = $2 LIMIT 1',
        [threadId, authenticatedClientId]
      );
      if (Array.isArray(threadRow?.rows[0]?.last_clean_context)) {
        history = threadRow.rows[0].last_clean_context as ChatTurn[];
      }
    }

    let totalTokens = 0;
    let retryCount = 0;
    let mode: 'live' | 'dry-run' = 'dry-run';
    let lastRawText = '';
    let normalModelOutput = '';
    let sanitized = sanitizeAndValidate('', ruleset);

    try {
      const normalPromise = body.includeComparison
        ? executeFoundationEngine(engine, body.prompt, body.prompt).catch((err) => ({
            rawText: `Normal model call failed: ${(err as Error).message}`,
            tokensUsed: 0,
            mode: 'dry-run' as const,
          }))
        : null;

      for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        const bundledPrompt = buildDualPhasePrompt(
          body.prompt,
          ruleset,
          attempt > 0 ? sanitized.validationErrors : [],
          history
        );
        const execResult = await executeFoundationEngine(engine, bundledPrompt, body.prompt);
        mode = execResult.mode;
        totalTokens += execResult.tokensUsed;
        lastRawText = execResult.rawText;

        sanitized = sanitizeAndValidate(lastRawText, ruleset);
        if (sanitized.recoverySuccess) {
          retryCount = attempt;
          break;
        }
        retryCount = attempt;
      }

      if (normalPromise) {
        const normalRes = await normalPromise;
        normalModelOutput = normalRes.rawText;
      }

      const latencyMs = Date.now() - startedAt;

      if (isDatabaseConnected()) {
        const pool = getPool();
        await pool?.query(
          `INSERT INTO audit_telemetry
            (client_id, schema_id, thread_id, selected_engine, tokens_used, drift_detected, recovery_success, retry_count, latency_ms, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
          [
            authenticatedClientId || null,
            body.schemaId || null,
            threadId,
            engine,
            totalTokens,
            sanitized.driftDetected,
            sanitized.recoverySuccess,
            retryCount,
            latencyMs,
            sanitized.recoverySuccess ? 'ok' : 'validation_failed',
          ]
        );

        if (authenticatedClientId && sanitized.recoverySuccess) {
          const cleanAssistantText =
            sanitized.cleanJson &&
            typeof sanitized.cleanJson === 'object' &&
            'answer' in sanitized.cleanJson &&
            typeof (sanitized.cleanJson as { answer?: unknown }).answer === 'string'
              ? (sanitized.cleanJson as { answer: string }).answer
              : JSON.stringify(sanitized.cleanJson);

          const updatedHistory: ChatTurn[] = [
            ...history,
            { role: 'user' as const, text: body.prompt },
            { role: 'assistant' as const, text: cleanAssistantText },
          ].slice(-12);

          await pool?.query(
            `INSERT INTO thread_registry (thread_id, client_id, locked_engine, last_clean_context, updated_at)
             VALUES ($1, $2, $3, $4, NOW())
             ON CONFLICT (thread_id) DO UPDATE
               SET last_clean_context = EXCLUDED.last_clean_context,
                   updated_at = NOW()
             WHERE thread_registry.client_id = EXCLUDED.client_id`,
            [threadId, authenticatedClientId, engine, JSON.stringify(updatedHistory)]
          );
        }
      }

      if (!sanitized.recoverySuccess) {
        res.status(422).json({
          error: 'Schema validation failed after retry',
          validationErrors: sanitized.validationErrors,
          threadId,
        });
        return;
      }

      const payload: OrchestrateResponse = {
        engine,
        threadId,
        mode,
        data: sanitized.cleanJson,
        telemetry: {
          tokensUsed: totalTokens,
          driftDetected: sanitized.driftDetected,
          recoverySuccess: sanitized.recoverySuccess,
          retryCount,
          latencyMs,
        },
      };

      if (body.includeComparison) {
        payload.comparison = {
          normalModelOutput,
          rawModelOutput: lastRawText,
          sanitizedPayload: sanitized.cleanJson,
        };
      }

      res.json(payload);
    } catch (err) {
      res.status(502).json({
        error: 'Engine orchestration failed',
        detail: (err as Error).message,
      });
    }
  });

  return app;
}

async function main() {
  const app = createApp();
  app.listen(env.port, '0.0.0.0', () => {
    console.log(`[project-c] middleware listening on port ${env.port}`);
  });

  const connected = await initDatabase();
  if (!connected && env.databaseUrl) {
    setTimeout(() => {
      initDatabase().catch(() => {});
    }, 2500);
  }
}

if (require.main === module) {
  main();
}
