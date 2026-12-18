export type EngineName = 'gemini';

export interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface OrchestrateRequest {
  prompt: string;
  engine?: EngineName;
  schemaId?: string;
  jsonRuleset?: Record<string, unknown>;
  threadId?: string;
  clientId?: string;
  history?: ChatTurn[];
  includeComparison?: boolean;
}

export interface EngineExecutionResult {
  rawText: string;
  tokensUsed: number;
  mode: 'live' | 'dry-run';
}

export interface SanitizedResult {
  cleanJson: unknown;
  driftDetected: boolean;
  recoverySuccess: boolean;
  validationErrors: string[];
}

export interface OrchestrateResponse {
  engine: EngineName;
  threadId: string;
  mode: 'live' | 'dry-run';
  data: unknown;
  telemetry: {
    tokensUsed: number;
    driftDetected: boolean;
    recoverySuccess: boolean;
    retryCount: number;
    latencyMs: number;
  };
  comparison?: {
    normalModelOutput: string;
    rawModelOutput: string;
    sanitizedPayload: unknown;
    originalAccuracy?: number;
    fixedAccuracy?: number;
    changesMade?: string[];
  };
}
