import { request } from '@/utils/request';
import { ENDPOINTS } from '@/services/endpoints';
import type { ApiMeta, ApiSuccess } from '@/types/api.d';

export interface BackupRecord {
  _id: string;
  status: 'creating' | 'ready' | 'failed';
  sizeBytes: number;
  fileCount: number;
  collectionCounts: Record<string, number>;
  createdBy: { fullName?: string; email?: string } | null;
  createdAt: string;
  expiresAt: string;
  error?: string;
}

export interface BackupPolicy {
  retentionDays: number;
  systemLogRetentionDays: number;
  automaticEnabled: boolean;
  intervalHours: number;
  lastAutomaticAt: string | null;
  updatedAt: string | null;
}

export interface StorageStats {
  database: { collections: number; dataBytes: number; storageBytes: number; indexBytes: number };
  backups: { count: number; sizeBytes: number };
}

export interface IntegrityResult {
  checkedAt: string;
  backups: { id: string; valid: boolean; reason?: string; sizeBytes?: number }[];
  references: { collection: string; field: string; target: string; invalidCount: number }[];
}

async function get<T>(url: string, params?: Record<string, unknown>) {
  const { data } = await request.get<ApiSuccess<T>>(url, { params });
  return data.data;
}

export async function listBackups(page = 1) {
  const { data } = await request.get<ApiSuccess<BackupRecord[]>>(ENDPOINTS.dataOps.backups, { params: { page, limit: 20 } });
  return { items: data.data, meta: data.meta as ApiMeta };
}

export const getBackupPolicy = () => get<BackupPolicy>(ENDPOINTS.dataOps.policy);
export const getStorageStats = () => get<StorageStats>(ENDPOINTS.dataOps.storage);
export const checkBackupIntegrity = () => get<IntegrityResult>(ENDPOINTS.dataOps.integrity, { page: 1, limit: 100 });

export async function createBackup() {
  const { data } = await request.post<ApiSuccess<BackupRecord>>(ENDPOINTS.dataOps.backups);
  return data.data;
}

export async function saveBackupPolicy(input: Pick<BackupPolicy, 'retentionDays' | 'systemLogRetentionDays' | 'automaticEnabled' | 'intervalHours'>) {
  const { data } = await request.put<ApiSuccess<BackupPolicy>>(ENDPOINTS.dataOps.policy, input);
  return data.data;
}

export const getExpiredBackupCount = () => get<{ count: number }>(ENDPOINTS.dataOps.expiredCount);

export async function cleanupExpiredBackups() {
  const { data } = await request.post<ApiSuccess<{ deleted: number }>>(ENDPOINTS.dataOps.cleanup);
  return data.data;
}

export async function restoreBackup(id: string) {
  const { data } = await request.post<ApiSuccess<{ targetDatabase: string; targetUploadDir: string; fileCount: number; collectionCounts: Record<string, number> }>>(ENDPOINTS.dataOps.restore(id));
  return data.data;
}
