import crypto from 'node:crypto';
import express from 'express';
import { env } from './config/env';
import { getPool, initDatabase, isDatabaseConnected } from './db/pool';
import { executeFoundationEngine } from './layers/engine';
import { buildDualPhasePrompt, resolveRuleset, RulesetError } from './layers/orchestrator';
import { sanitizeAndValidate, validateJsonSchemaDefinition } from './layers/sanitizer';
import {
  AuthenticatedRequest,
  extractBearerOrHeaderKey,
  generateClientApiKey,
  requireAdminAuth,
  requireClientAuth,
  resolveClientFromRequest,
} from './middleware/auth';
import { EngineName, OrchestrateRequest, OrchestrateResponse } from './types';

const MAX_RETRIES = 1;

export function createApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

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

  app.get('/', (_req, res) => {
    res.type('html').send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>PROJECT-C Middleware</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 860px; margin: 2rem auto; padding: 0 1rem; color: #111; }
    .card { border: 1px solid #ddd; border-radius: 8px; padding: 1rem; margin-bottom: 1rem; }
    textarea, select, input, button { font: inherit; }
    textarea { width: 100%; min-height: 80px; padding: .5rem; box-sizing: border-box; }
    .row { display: flex; flex-wrap: wrap; gap: .75rem; align-items: center; margin-bottom: .75rem; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-top: 1rem; }
    pre { background: #f6f8fa; padding: .75rem; border-radius: 6px; overflow: auto; white-space: pre-wrap; }
    .hidden { display: none; }
  </style>
</head>
<body>
  <h1>PROJECT-C Middleware</h1>
  <p>Middleware API is running with Gemini. End-user mode returns clean results invisibly; enable comparison below only when inspecting raw vs. fixed output.</p>
  <div class="card">
    <div class="row">
      <label>Engine:
        <select id="engine">
          <option value="gemini" selected>Gemini</option>
        </select>
      </label>
      <label>
        <input type="checkbox" id="compare" /> Show raw vs. fixed comparison
      </label>
    </div>
    <div class="row">
      <input id="apiKey" type="password" placeholder="Optional Client API Key (x-api-key)" style="flex:1; min-width:220px; padding:.4rem;" />
      <input id="schemaId" type="text" placeholder="Optional Schema ID (UUID)" style="flex:1; min-width:220px; padding:.4rem;" />
    </div>
    <p><textarea id="prompt" placeholder="Enter a prompt to test middleware orchestration..."></textarea></p>
    <button id="run">Run Orchestrator</button>
  </div>
  <div id="output" class="card hidden">
    <h3>Result</h3>
    <pre id="clean"></pre>
    <div id="compareBox" class="grid hidden">
      <div><strong>Original Model Raw Output</strong><pre id="raw"></pre></div>
      <div><strong>Middleware Sanitized Output</strong><pre id="fixed"></pre></div>
    </div>
  </div>
  <script>
    document.getElementById('run').onclick = async () => {
      const prompt = document.getElementById('prompt').value.trim();
      if (!prompt) return;
      const engine = document.getElementById('engine').value;
      const includeComparison = document.getElementById('compare').checked;
      const apiKey = document.getElementById('apiKey').value.trim();
      const schemaId = document.getElementById('schemaId').value.trim();
      const headers = { 'Content-Type': 'application/json' };
      if (apiKey) headers['x-api-key'] = apiKey;
      const payload = { prompt, engine, includeComparison };
      if (schemaId) payload.schemaId = schemaId;

      const res = await fetch('/v1/orchestrate', {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      document.getElementById('output').classList.remove('hidden');
      const box = document.getElementById('compareBox');
      if (!res.ok) {
        document.getElementById('clean').textContent = JSON.stringify(json, null, 2);
        box.classList.add('hidden');
        return;
      }
      document.getElementById('clean').textContent = JSON.stringify(json.data, null, 2);
      if (includeComparison && json.comparison) {
        box.classList.remove('hidden');
        document.getElementById('raw').textContent = json.comparison.rawModelOutput;
        document.getElementById('fixed').textContent = JSON.stringify(json.comparison.sanitizedPayload, null, 2);
      } else {
        box.classList.add('hidden');
      }
    };
  </script>
</body>
</html>`);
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

    let totalTokens = 0;
    let retryCount = 0;
    let mode: 'live' | 'dry-run' = 'dry-run';
    let lastRawText = '';
    let sanitized = sanitizeAndValidate('', ruleset);

    try {
      for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        const bundledPrompt = buildDualPhasePrompt(
          body.prompt,
          ruleset,
          attempt > 0 ? sanitized.validationErrors : []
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
  await initDatabase();
  const app = createApp();
  app.listen(env.port, () => {
    console.log(`[project-c] middleware listening on port ${env.port}`);
  });
}

if (require.main === module) {
  main();
}
