# PROJECT-C — AI Output-Enforcement & Memory-Safe Middleware

Middleware sitting between a client interface and Google Gemini to enforce strict JSON schemas without sacrificing reasoning quality ("No Quality Tax") or polluting long-running thread memory.

## Architecture

1. **Layer 1 (Client Interface / Return):** Consumes sanitized responses cleanly (plus an optional raw-vs-fixed comparison toggle).
2. **Layer 2 (Unified API Orchestrator + Schema Registry):** Resolves `json_ruleset` from PostgreSQL and injects Dual-Phase (`Phase 1: Latent Reasoning`, `Phase 2: Intrinsic Audit`) instructions.
3. **Layer 3 & 4 (Target Foundation Engine):** Executes Gemini (runs in `dry-run` mode automatically until `GEMINI_API_KEY` is provided).
4. **Layer 5 (Deterministic Parser):** Extracts pure JSON, validates against `json_ruleset` via `Ajv`, retries once on validation failure, and logs `audit_telemetry`.

## Database Schema

Defined in [`sql/001_init.sql`](sql/001_init.sql) and applied automatically on startup when `DATABASE_URL` is configured (e.g. via a free-forever Neon PostgreSQL database):
- `client_registry` (hashed API keys)
- `schema_registry` (versioned JSON rulesets & supported engines)
- `thread_registry` (engine lock & clean context sync)
- `audit_telemetry` (tokens, drift detection, recovery status, retries, latency)

## Continuous Deployment (Render)

- **Render:** Included [`render.yaml`](render.yaml) configures the Node web service with `autoDeploy: true` on `main`. Add `GEMINI_API_KEY` and `DATABASE_URL` in Render Environment settings.
