import crypto from 'node:crypto';
import express from 'express';
import { env } from './config/env';
import { getPool, initDatabase, isDatabaseConnected } from './db/pool';
import { executeFoundationEngine } from './layers/engine';
import { buildDualPhasePrompt, resolveRuleset } from './layers/orchestrator';
import { sanitizeAndValidate } from './layers/sanitizer';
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

  app.get('/v1/telemetry', async (_req, res) => {
    if (!isDatabaseConnected()) {
      res.status(503).json({ error: 'Database not connected. Set DATABASE_URL first.' });
      return;
    }
    const pool = getPool();
    const result = await pool?.query(
      `SELECT log_id, thread_id, selected_engine, tokens_used, drift_detected, recovery_success, retry_count, latency_ms, status, created_at
       FROM audit_telemetry
       ORDER BY created_at DESC
       LIMIT 50`
    );
    res.json({ logs: result?.rows || [] });
  });

  app.get('/v1/schemas', async (_req, res) => {
    if (!isDatabaseConnected()) {
      res.status(503).json({ error: 'Database not connected. Set DATABASE_URL first.' });
      return;
    }
    const pool = getPool();
    const result = await pool?.query(
      `SELECT schema_id, client_id, use_case_name, version, json_ruleset, supported_engines, is_active, created_at
       FROM schema_registry
       WHERE is_active = TRUE
       ORDER BY created_at DESC
       LIMIT 50`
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
    textarea, select, button { font: inherit; }
    textarea { width: 100%; min-height: 80px; padding: .5rem; box-sizing: border-box; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-top: 1rem; }
    pre { background: #f6f8fa; padding: .75rem; border-radius: 6px; overflow: auto; white-space: pre-wrap; }
    .hidden { display: none; }
  </style>
</head>
<body>
  <h1>PROJECT-C Middleware</h1>
  <p>Middleware API is running with Gemini. End-user mode returns clean results invisibly; enable comparison below only when inspecting raw vs. fixed output.</p>
  <div class="card">
    <label>Engine:
      <select id="engine">
        <option value="gemini" selected>Gemini</option>
      </select>
    </label>
    <label style="margin-left:1rem;">
      <input type="checkbox" id="compare" /> Show raw vs. fixed comparison
    </label>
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
      const res = await fetch('/v1/orchestrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, engine, includeComparison })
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

    const engine: EngineName = 'gemini';
    const threadId = body.threadId || crypto.randomUUID();
    const ruleset = await resolveRuleset(body.schemaId, body.jsonRuleset);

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
            body.clientId || null,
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
