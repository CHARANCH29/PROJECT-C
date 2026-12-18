import { env } from '../config/env';
import { EngineExecutionResult, EngineName } from '../types';

const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504]);
const FALLBACK_MODELS = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];

async function requestGeminiModel(model: string, prompt: string): Promise<EngineExecutionResult> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.geminiApiKey}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
    }),
  });

  if (!res.ok) {
    const errBody = await res.text();
    const err = new Error(`Gemini API error (${res.status}): ${errBody}`) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }

  const data = await res.json() as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    usageMetadata?: { totalTokenCount?: number };
  };

  const rawText = data.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
  const tokensUsed = data.usageMetadata?.totalTokenCount || 0;
  return { rawText, tokensUsed, mode: 'live' };
}

async function callGemini(prompt: string): Promise<EngineExecutionResult> {
  const candidates = Array.from(new Set([env.geminiModel, ...FALLBACK_MODELS].filter(Boolean)));
  let lastError: Error | null = null;

  for (let i = 0; i < candidates.length; i++) {
    const model = candidates[i];
    const maxAttempts = i === 0 ? 2 : 1;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await requestGeminiModel(model, prompt);
      } catch (err) {
        const typedErr = err as Error & { status?: number };
        lastError = typedErr;
        const status = typedErr.status;
        const canRetrySame = typeof status === 'number' && RETRYABLE_STATUSES.has(status) && attempt < maxAttempts;
        const canFallback = typeof status === 'number' && (RETRYABLE_STATUSES.has(status) || status === 404);

        if (canRetrySame) {
          await new Promise((r) => setTimeout(r, 650));
          continue;
        }
        if (canFallback) {
          break;
        }
        throw typedErr;
      }
    }
  }

  throw lastError || new Error('Gemini API temporarily unavailable after retries');
}

/**
 * Layer 3 & 4 (Target Foundation Engine):
 * Dispatches to Gemini when GEMINI_API_KEY is set, or returns a realistic
 * dry-run payload with deliberate conversational wrapper so Layer 5 sanitization can be verified.
 */
export async function executeFoundationEngine(
  engine: EngineName,
  bundledPrompt: string,
  originalPrompt: string
): Promise<EngineExecutionResult> {
  if (env.geminiApiKey) {
    return callGemini(bundledPrompt);
  }

  const wantsAuditFields = bundledPrompt.includes('"original_accuracy"');
  const simulatedJson = wantsAuditFields
    ? JSON.stringify({
        answer: `[${engine.toUpperCase()} dry-run] Self-healed answer for: ${originalPrompt}`,
        key_points: [
          'Dual-phase reasoning executed without quality tax',
          'Full conversation memory applied',
        ],
        original_accuracy: 74,
        fixed_accuracy: 96,
        changes_made: [
          'Added missing clarity and structure from full chat history',
          'Verified answer directly against user prompt',
        ],
      }, null, 2)
    : JSON.stringify({
        answer: `[${engine.toUpperCase()} dry-run] Processed prompt: ${originalPrompt}`,
        confidence: 0.96,
        key_points: [
          'Dual-phase reasoning executed without quality tax',
          'Middleware deterministic parser stripped conversational wrapper',
        ],
      }, null, 2);

  return {
    rawText: `Sure! Here is the structured response:\n\`\`\`json\n${simulatedJson}\n\`\`\`\nLet me know if you need anything else.`,
    tokensUsed: 128,
    mode: 'dry-run',
  };
}
