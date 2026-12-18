import Ajv from 'ajv';
import { SanitizedResult } from '../types';

const ajv = new Ajv({ allErrors: true });

/**
 * Validates that a user-supplied ruleset compiles as a valid JSON Schema.
 */
export function validateJsonSchemaDefinition(ruleset: unknown): { valid: boolean; error?: string } {
  if (!ruleset || typeof ruleset !== 'object' || Array.isArray(ruleset)) {
    return { valid: false, error: 'jsonRuleset must be a JSON object' };
  }
  try {
    ajv.compile(ruleset as Record<string, unknown>);
    return { valid: true };
  } catch (err) {
    return { valid: false, error: (err as Error).message };
  }
}

/**
 * Extracts the outermost JSON object or array from raw model text,
 * stripping markdown code fences and surrounding conversational fluff.
 */
function extractJsonCandidate(rawText: string): { candidate: string; hadFluff: boolean } {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fencedMatch?.[1]) {
    return { candidate: fencedMatch[1].trim(), hadFluff: true };
  }

  const firstBrace = trimmed.indexOf('{');
  const firstBracket = trimmed.indexOf('[');
  const start = firstBrace === -1
    ? firstBracket
    : firstBracket === -1
      ? firstBrace
      : Math.min(firstBrace, firstBracket);

  if (start === -1) {
    return { candidate: trimmed, hadFluff: false };
  }

  const openChar = trimmed[start];
  const closeChar = openChar === '{' ? '}' : ']';
  const end = trimmed.lastIndexOf(closeChar);

  if (end <= start) {
    return { candidate: trimmed, hadFluff: start > 0 };
  }

  const candidate = trimmed.slice(start, end + 1);
  const hadFluff = start > 0 || end < trimmed.length - 1;
  return { candidate, hadFluff };
}

/**
 * Layer 5 (Deterministic Parser):
 * Strips non-JSON text, parses JSON, and enforces strict schema compliance via Ajv.
 */
export function sanitizeAndValidate(
  rawText: string,
  ruleset: Record<string, unknown>
): SanitizedResult {
  const { candidate, hadFluff } = extractJsonCandidate(rawText);

  let parsed: unknown;
  try {
    parsed = JSON.parse(candidate);
  } catch (err) {
    return {
      cleanJson: null,
      driftDetected: true,
      recoverySuccess: false,
      validationErrors: [`Invalid JSON: ${(err as Error).message}`],
    };
  }

  const validate = ajv.compile(ruleset);
  const valid = validate(parsed);

  if (!valid) {
    const errors = (validate.errors || []).map(
      (e) => `${e.instancePath || '/'} ${e.message || 'schema mismatch'}`.trim()
    );
    return {
      cleanJson: parsed,
      driftDetected: true,
      recoverySuccess: false,
      validationErrors: errors,
    };
  }

  return {
    cleanJson: parsed,
    driftDetected: hadFluff,
    recoverySuccess: true,
    validationErrors: [],
  };
}
