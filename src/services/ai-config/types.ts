export type AiConfigItemStatus = 'open' | 'in_progress' | 'resolved';

export interface AiConfigItem {
  _id: string;
  owner: string;
  title: string;
  content: string;
  status: AiConfigItemStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AiConfigItemFilters {
  page?: number;
  limit?: number;
  status?: AiConfigItemStatus;
}

export interface CreateAiConfigItemInput {
  title: string;
  content: string;
}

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
