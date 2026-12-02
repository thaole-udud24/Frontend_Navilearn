import { request } from '@/utils/request';
import { ENDPOINTS } from '@/services/endpoints';
import type { ApiSuccess } from '@/types/api.d';
import type { CreateAiConfigItemInput, AiConfigItem, AiConfigItemFilters, AiServiceConfig, AiFeatureKey, AiConfigTestResult } from './types';

export async function listAiConfigItems(filters: AiConfigItemFilters): Promise<ApiSuccess<AiConfigItem[]>> {
  const { data } = await request.get<ApiSuccess<AiConfigItem[]>>(ENDPOINTS.aiConfigItems.list, {
    params: filters,
  });
  return data;
}

export async function createAiConfigItem(input: CreateAiConfigItemInput): Promise<AiConfigItem> {
  const { data } = await request.post<ApiSuccess<AiConfigItem>>(ENDPOINTS.aiConfigItems.create, input);
  return data.data;
}

export async function getCurrentAiConfig(): Promise<AiServiceConfig> {
  const { data } = await request.get<ApiSuccess<AiServiceConfig>>(ENDPOINTS.aiConfigItems.current);
  return data.data;
}

export async function updateCurrentAiConfig(input: {
  model?: string;
  limits?: { maxPromptChars?: number | null; maxOutputTokensPerRequest?: number | null };
}): Promise<AiServiceConfig> {
  const { data } = await request.patch<ApiSuccess<AiServiceConfig>>(ENDPOINTS.aiConfigItems.current, input);
  return data.data;
}

export async function setAiFeature(feature: AiFeatureKey, enabled: boolean): Promise<AiServiceConfig> {
  const { data } = await request.patch<ApiSuccess<AiServiceConfig>>(ENDPOINTS.aiConfigItems.feature(feature), { enabled });
  return data.data;
}

export async function testCurrentAiConfig(question: string): Promise<AiConfigTestResult> {
  const { data } = await request.post<ApiSuccess<AiConfigTestResult>>(ENDPOINTS.aiConfigItems.test, { question });
  return data.data;
}

export interface AiUsageReport {
  range: { from: string; to: string };
  timezone: string;
  retentionDays: number;
  totals: { requests: number; errors: number; inputTokens: number; outputTokens: number; pricedRequests: number; estimatedCostUsd: number | null };
  days: { date: string; requests: number; errors: number }[];
  features: { feature: string; requests: number; errors: number }[];
}

export interface AiHelpDistribution {
  range: { from: string; to: string };
  totalAttempts: number;
  assistedAttempts: number;
  helpCount: number;
  averageHelpRatio: number;
  verificationRequired: number;
  levels: { level: number; attempts: number; percent: number }[];
}

export async function getAiUsageReport(from: string, to: string): Promise<AiUsageReport> {
  const { data } = await request.get<ApiSuccess<AiUsageReport>>(ENDPOINTS.aiConfigItems.usage, { params: { from, to } });
  return data.data;
}

export async function getAiHelpDistribution(from: string, to: string): Promise<AiHelpDistribution> {
  const { data } = await request.get<ApiSuccess<AiHelpDistribution>>(ENDPOINTS.aiConfigItems.helpDistribution, { params: { from, to } });
  return data.data;
}

export interface AiAnswerReport {
  _id: string;
  owner: string;
  kind: string;
  prompt: string;
  response: string;
  reportReason: string;
  reportedAt: string;
  reportStatus: 'open' | 'resolved';
  resolutionNote?: string;
  resolvedAt?: string;
}

export interface AiServiceStatus {
  provider: string;
  model: string;
  mode: 'live' | 'stub';
  apiKeyConfigured: boolean;
  documentAnalysisEnabled: boolean;
  lastUsage: { success: boolean; createdAt: string; feature: string; model: string } | null;
  index: { personal: AiIndexCounts; shared: AiIndexCounts };
  checkedAt: string;
}
interface AiIndexCounts { total: number; indexed: number; pending: number; failed: number }

export async function listAiAnswerReports(status: 'open' | 'resolved', page: number): Promise<ApiSuccess<AiAnswerReport[]>> {
  const { data } = await request.get<ApiSuccess<AiAnswerReport[]>>(ENDPOINTS.aiConfigItems.reports, { params: { status, page, limit: 10 } });
  return data;
}
export async function resolveAiAnswerReport(id: string, note: string): Promise<void> {
  await request.patch(ENDPOINTS.aiConfigItems.resolveReport(id), { note });
}
export async function getAiServiceStatus(): Promise<AiServiceStatus> {
  const { data } = await request.get<ApiSuccess<AiServiceStatus>>(ENDPOINTS.aiConfigItems.serviceStatus);
  return data.data;
}
export async function requestAiReindex(scope: 'personal' | 'shared', documentId?: string, conceptId?: string): Promise<{ queued: number }> {
  const { data } = await request.post<ApiSuccess<{ queued: number }>>(ENDPOINTS.aiConfigItems.reindex, { scope, documentId, conceptId });
  return data.data;
}
