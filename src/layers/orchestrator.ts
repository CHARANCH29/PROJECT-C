import { getPool, isDatabaseConnected } from '../db/pool';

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

/**
 * Layer 2 (Unified API Orchestrator + Schema Registry):
 * Resolves the active JSON ruleset and builds the dual-phase prompt instructions.
 */
export async function resolveRuleset(
  schemaId?: string,
  inlineRuleset?: Record<string, unknown>
): Promise<Record<string, unknown>> {
  if (inlineRuleset && Object.keys(inlineRuleset).length > 0) {
    return inlineRuleset;
  }

  if (schemaId && isDatabaseConnected()) {
    const pool = getPool();
    if (pool) {
      const result = await pool.query(
        'SELECT json_ruleset FROM schema_registry WHERE schema_id = $1 AND is_active = TRUE LIMIT 1',
        [schemaId]
      );
      if (result.rows[0]?.json_ruleset) {
        return result.rows[0].json_ruleset as Record<string, unknown>;
      }
    }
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
  repairErrors: string[] = []
): string {
  const repairNote = repairErrors.length > 0
    ? `\nPREVIOUS OUTPUT FAILED VALIDATION. Fix these errors strictly:\n- ${repairErrors.join('\n- ')}\n`
    : '';

  return [
    'Phase 1 (Latent Reasoning): Reason thoroughly and accurately about the user request without sacrificing depth.',
    'Phase 2 (Intrinsic Audit): Convert your final conclusion strictly into valid JSON matching the JSON Schema below.',
    'Output ONLY the final JSON object with no surrounding prose or markdown fences.',
    repairNote,
    'JSON Schema:',
    JSON.stringify(ruleset, null, 2),
    '',
    `User Prompt: ${userPrompt}`,
  ].join('\n');
}
