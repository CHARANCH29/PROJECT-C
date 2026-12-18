import { env } from '../config/env';
import { EngineExecutionResult, EngineName } from '../types';

async function callGemini(prompt: string): Promise<EngineExecutionResult> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${env.geminiModel}:generateContent?key=${env.geminiApiKey}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
    }),
  });

  if (!res.ok) {
    throw new Error(`Gemini API error (${res.status}): ${await res.text()}`);
  }

  const data = await res.json() as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    usageMetadata?: { totalTokenCount?: number };
  };

  const rawText = data.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
  const tokensUsed = data.usageMetadata?.totalTokenCount || 0;
  return { rawText, tokensUsed, mode: 'live' };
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
