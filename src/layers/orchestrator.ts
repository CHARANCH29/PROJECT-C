import { getPool, isDatabaseConnected } from '../db/pool';
import { ChatTurn } from '../types';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export class RulesetError extends Error {
  constructor(public readonly statusCode: number, message: string) {
    super(message);
  }
}

export const DEFAULT_JSON_RULESET: Record<string, unknown> = {
  type: 'object',
  required: ['answer', 'confidence', 'key_points'],
  additionalProperties: false,
  properties: {
    answer: { type: 'string' },
    confidence: { type: 'number', minimum: 0, maximum: 1 },
    key_points: {
      type: 'array',
      items: { type: 'string' },
    },
  },
};

export const SANITIZE_AUDIT_RULESET: Record<string, unknown> = {
  type: 'object',
  required: ['answer', 'key_points', 'original_accuracy', 'fixed_accuracy', 'changes_made'],
  additionalProperties: false,
  properties: {
    answer: { type: 'string' },
    key_points: {
      type: 'array',
      items: { type: 'string' },
    },
    original_accuracy: { type: 'number', minimum: 0, maximum: 100 },
    fixed_accuracy: { type: 'number', minimum: 0, maximum: 100 },
    changes_made: {
      type: 'array',
      items: { type: 'string' },
    },
  },
};

/**
 * Layer 2 (Unified API Orchestrator + Schema Registry):
 * Resolves the active JSON ruleset with strict tenant isolation when schemaId is supplied.
 */
export async function resolveRuleset(
  schemaId?: string,
  inlineRuleset?: Record<string, unknown>,
  clientId?: string
): Promise<Record<string, unknown>> {
  if (inlineRuleset && Object.keys(inlineRuleset).length > 0) {
    return inlineRuleset;
  }

  if (schemaId) {
    if (!UUID_RE.test(schemaId)) {
      throw new RulesetError(400, 'schemaId must be a valid UUID');
    }
    if (!isDatabaseConnected()) {
      throw new RulesetError(503, 'Database not connected. Cannot resolve schemaId.');
    }
    if (!clientId) {
      throw new RulesetError(401, 'Client API key is required when specifying schemaId');
    }

    const pool = getPool();
    const result = await pool?.query(
      `SELECT json_ruleset
       FROM schema_registry
       WHERE schema_id = $1 AND client_id = $2 AND is_active = TRUE
       LIMIT 1`,
      [schemaId, clientId]
    );

    if (!result?.rows[0]?.json_ruleset) {
      throw new RulesetError(404, 'Active schema not found for this client');
    }

    return result.rows[0].json_ruleset as Record<string, unknown>;
  }

  return DEFAULT_JSON_RULESET;
}

/**
 * Injects Phase 1 (Latent Reasoning) + Phase 2 (Intrinsic Audit) instructions
 * into a single prompt bundle so the model reasons freely before enforcing strict JSON.
 */
export function buildDualPhasePrompt(
  userPrompt: string,
  ruleset: Record<string, unknown>,
  repairErrors: string[] = [],
  history: ChatTurn[] = []
): string {
  const repairNote = repairErrors.length > 0
    ? `\nPREVIOUS OUTPUT FAILED VALIDATION. Fix these errors strictly:\n- ${repairErrors.join('\n- ')}\n`
    : '';

  const historyBlock = history.length > 0
    ? `\nFull Conversation History (oldest to newest):\n${history.slice(-24).map((t) => `${t.role === 'user' ? 'User' : 'Gemini'}: ${t.text}`).join('\n\n')}\n`
    : '';

  return [
    'Phase 1 (Latent Reasoning): Reason thoroughly and accurately about the user request without sacrificing depth.',
    'Phase 2 (Intrinsic Audit): Convert your final conclusion strictly into valid JSON matching the JSON Schema below.',
    'Output ONLY the final JSON object with no surrounding prose or markdown fences.',
    repairNote,
    historyBlock,
    'JSON Schema:',
    JSON.stringify(ruleset, null, 2),
    '',
    `User Prompt: ${userPrompt}`,
  ].join('\n');
}
