import { request } from '@/utils/request';
import { ENDPOINTS } from '@/services/endpoints';
import type { ApiSuccess } from '@/types/api.d';
import type {
  AiAnswerReport,
  AiAnswerReportStatus,
  AiConfigTestResult,
  AiFeatureKey,
  AiHelpDistribution,
  AiReindexResult,
  AiServiceConfig,
  AiServiceStatus,
  AiUsageReport,
} from './types';

export async function getCurrentAiConfig(): Promise<AiServiceConfig> {
  const { data } = await request.get<ApiSuccess<AiServiceConfig>>(ENDPOINTS.aiConfigItems.current);
  return data.data;
}

export async function updateCurrentAiConfig(input: {
  model?: string;
  limits?: { maxPromptChars: number | null; maxOutputTokensPerRequest: number | null };
}): Promise<AiServiceConfig> {
  const { data } = await request.patch<ApiSuccess<AiServiceConfig>>(ENDPOINTS.aiConfigItems.current, input);
  return data.data;
}

export async function setAiFeature(feature: AiFeatureKey, enabled: boolean): Promise<AiServiceConfig> {
  const { data } = await request.patch<ApiSuccess<AiServiceConfig>>(ENDPOINTS.aiConfigItems.feature(feature), {
    enabled,
  });
  return data.data;
}

export async function testCurrentAiConfig(question: string): Promise<AiConfigTestResult> {
  const { data } = await request.post<ApiSuccess<AiConfigTestResult>>(ENDPOINTS.aiConfigItems.test, { question });
  return data.data;
}

export async function getAiUsageReport(from: string, to: string): Promise<AiUsageReport> {
  const { data } = await request.get<ApiSuccess<AiUsageReport>>(ENDPOINTS.aiConfigItems.usage, {
    params: { from, to },
  });
  return data.data;
}

export async function getAiHelpDistribution(from: string, to: string): Promise<AiHelpDistribution> {
  const { data } = await request.get<ApiSuccess<AiHelpDistribution>>(ENDPOINTS.aiConfigItems.helpDistribution, {
    params: { from, to },
  });
  return data.data;
}

export async function listAiAnswerReports(
  status: AiAnswerReportStatus,
  page: number,
): Promise<ApiSuccess<AiAnswerReport[]>> {
  const { data } = await request.get<ApiSuccess<AiAnswerReport[]>>(ENDPOINTS.aiConfigItems.reports, {
    params: { status, page },
  });
  return data;
}

export async function resolveAiAnswerReport(id: string, note: string): Promise<AiAnswerReport> {
  const { data } = await request.patch<ApiSuccess<AiAnswerReport>>(ENDPOINTS.aiConfigItems.resolveReport(id), {
    note,
  });
  return data.data;
}

export async function getAiServiceStatus(): Promise<AiServiceStatus> {
  const { data } = await request.get<ApiSuccess<AiServiceStatus>>(ENDPOINTS.aiConfigItems.serviceStatus);
  return data.data;
}

export async function requestAiReindex(
  scope: 'personal' | 'shared',
  documentId?: string,
  conceptId?: string,
): Promise<AiReindexResult> {
  const { data } = await request.post<ApiSuccess<AiReindexResult>>(ENDPOINTS.aiConfigItems.reindex, {
    scope,
    ...(documentId ? { documentId } : {}),
    ...(conceptId ? { conceptId } : {}),
  });
  return data.data;
}
