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
