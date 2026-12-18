# PROJECT-C — AI Output-Enforcement & Memory-Safe Middleware

Middleware sitting between a client interface and Google Gemini to enforce strict JSON schemas without sacrificing reasoning quality ("No Quality Tax") or polluting long-running thread memory.

## Architecture

1. **Layer 1 (Client Interface / Return):** Consumes sanitized responses cleanly (plus an optional raw-vs-fixed comparison toggle).
2. **Layer 2 (Unified API Orchestrator + Schema Registry):** Resolves `json_ruleset` from PostgreSQL with tenant isolation and injects Dual-Phase (`Phase 1: Latent Reasoning`, `Phase 2: Intrinsic Audit`) instructions.
3. **Layer 3 & 4 (Target Foundation Engine):** Executes Gemini (runs in `dry-run` mode automatically until `GEMINI_API_KEY` is provided).
4. **Layer 5 (Deterministic Parser):** Extracts pure JSON, validates against `json_ruleset` via `Ajv`, retries once on validation failure, and logs `audit_telemetry`.

## API Endpoints

- `GET /health` — Service, database, and Gemini engine readiness.
- `POST /v1/clients` *(Header: `x-admin-key` matching `ADMIN_API_KEY`)* — Registers a client and issues a hashed API key (`projc_...`).
- `POST /v1/schemas` *(Header: `x-api-key`)* — Validates and versions a custom `jsonRuleset` for a `useCaseName`.
- `GET /v1/default-schema` — Returns the default JSON ruleset used when no `schemaId` is selected.
- `GET /v1/schemas` *(Header: `x-api-key`)* — Lists active schemas belonging to the authenticated client.
- `GET /v1/telemetry` *(Header: `x-api-key`)* — Lists recent `audit_telemetry` execution logs for the authenticated client.
- `POST /v1/threads/sync` *(Optional `x-api-key`)* — Silently persists full conversation turns (`threadId`, `turns`) into `thread_registry` for full-context verification.
- `POST /v1/sanitize` *(Optional `x-api-key`)* — Validates raw model output (e.g., from the `extension/` Chrome extension on `gemini.google.com`) and self-heals schema drift via Gemini using full thread history.
- `POST /v1/orchestrate` *(Optional `x-api-key`, required when `schemaId` is provided or `REQUIRE_CLIENT_AUTH=true`)* — Runs Dual-Phase orchestration and deterministic sanitization.

## Chrome Extension (`extension/`)

See [`extension/README.md`](extension/README.md) to load the Manifest V3 **PROJECT-C · Gemini Schema Shield** extension onto `https://gemini.google.com`.

## Database Schema

Defined in [`sql/001_init.sql`](sql/001_init.sql) and applied automatically on startup when `DATABASE_URL` is configured (e.g. via a free-forever Neon PostgreSQL database):
- `client_registry` (hashed API keys)
- `schema_registry` (versioned JSON rulesets & supported engines)
- `thread_registry` (engine lock & clean context sync)
- `audit_telemetry` (tokens, drift detection, recovery status, retries, latency)

## Continuous Deployment (Render)

- **Render:** Included [`render.yaml`](render.yaml) configures the Node web service with `autoDeploy: true` on `main`. Set `GEMINI_API_KEY`, `DATABASE_URL`, and `ADMIN_API_KEY` in Render Environment settings.
