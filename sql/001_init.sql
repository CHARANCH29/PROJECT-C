-- Internal Middleware Database (IP)
-- Implements CLIENT_REGISTRY, SCHEMA_REGISTRY, AUDIT_TELEMETRY, and thread mapping
-- for LINKS_VIA_API -> external CLOUD_NATIVE_MEMORY (Google Gemini).

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS client_registry (
  client_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name TEXT NOT NULL,
  api_key_prefix TEXT NOT NULL,
  api_key_hash TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS schema_registry (
  schema_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES client_registry(client_id) ON DELETE CASCADE,
  use_case_name TEXT NOT NULL,
  version INT NOT NULL DEFAULT 1,
  json_ruleset JSONB NOT NULL,
  supported_engines TEXT[] NOT NULL DEFAULT ARRAY['gemini'],
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (client_id, use_case_name, version)
);

CREATE TABLE IF NOT EXISTS thread_registry (
  thread_id TEXT PRIMARY KEY,
  client_id UUID REFERENCES client_registry(client_id) ON DELETE CASCADE,
  locked_engine TEXT NOT NULL DEFAULT 'gemini' CHECK (locked_engine IN ('gemini')),
  last_clean_context JSONB,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE thread_registry ALTER COLUMN client_id DROP NOT NULL;

CREATE TABLE IF NOT EXISTS audit_telemetry (
  log_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES client_registry(client_id) ON DELETE SET NULL,
  schema_id UUID REFERENCES schema_registry(schema_id) ON DELETE SET NULL,
  thread_id TEXT,
  selected_engine TEXT NOT NULL DEFAULT 'gemini' CHECK (selected_engine IN ('gemini')),
  tokens_used INT NOT NULL DEFAULT 0,
  drift_detected BOOLEAN NOT NULL DEFAULT FALSE,
  recovery_success BOOLEAN NOT NULL DEFAULT TRUE,
  retry_count INT NOT NULL DEFAULT 0,
  latency_ms INT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'ok',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_telemetry_client_created
  ON audit_telemetry (client_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_telemetry_thread
  ON audit_telemetry (thread_id);
