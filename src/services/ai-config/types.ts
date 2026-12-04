export type AiFeatureKey =
  | 'qa' | 'explain_wrong' | 'practice_question' | 'essay_feedback'
  | 'generate_plan' | 'generate_question' | 'generate_concept'
  | 'generate_template' | 'knowledge_proposal' | 'grade_essay' | 'doc_analysis';

export interface AiServiceConfig {
  provider: 'gemini';
  model: string;
  mode: 'live' | 'stub';
  apiKeyConfigured: boolean;
  features: Record<AiFeatureKey, boolean>;
  limits: {
    requestsPerStudentPerDay: number | null;
    maxPromptChars: number | null;
    maxOutputTokensPerRequest: number | null;
  };
  updatedAt: string | null;
}

export interface AiConfigTestResult {
  answer: string;
  provider: string;
  model: string;
  maxOutputTokens: number | null;
  latencyMs: number;
}

export interface AiUsageReport {
  range: { from: string; to: string };
  timezone: 'UTC';
  retentionDays: number;
  totals: {
    requests: number;
    errors: number;
    inputTokens: number;
    outputTokens: number;
    pricedRequests: number;
    estimatedCostUsd: number | null;
  };
  days: { date: string; requests: number; errors: number }[];
  features: { feature: string; requests: number; errors: number }[];
}

export interface AiHelpDistribution {
  range: { from: string; to: string };
  timezone: 'UTC';
  totalAttempts: number;
  assistedAttempts: number;
  helpCount: number;
  averageHelpRatio: number;
  verificationRequired: number;
  levels: { level: number; attempts: number; percent: number }[];
}

export type AiAnswerReportStatus = 'open' | 'resolved';

export interface AiAnswerReport {
  _id: string;
  owner: string;
  kind: string;
  prompt: string;
  response: string;
  sources?: unknown[];
  rating?: number | null;
  reportReason?: string | null;
  reportedAt: string;
  reportStatus: AiAnswerReportStatus;
  resolutionNote?: string | null;
  resolvedAt?: string | null;
  resolvedBy?: string | null;
  createdAt: string;
}

export interface AiServiceStatus {
  provider: string;
  model: string;
  mode: 'live' | 'stub';
  apiKeyConfigured: boolean;
  documentAnalysisEnabled: boolean;
  lastUsage: { success: boolean; createdAt: string; feature: string; model: string } | null;
  index: {
    personal: { total: number; indexed: number; pending: number; failed: number };
    shared: { total: number; indexed: number; pending: number; failed: number };
  };
  checkedAt: string;
}

export interface AiReindexResult {
  queued: number;
  scope: 'personal' | 'shared';
  documentId: string | null;
  conceptId: string | null;
}
