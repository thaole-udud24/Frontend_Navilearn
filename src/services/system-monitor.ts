import { request } from '@/utils/request';
import { ENDPOINTS } from '@/services/endpoints';
import type { ApiMeta, ApiSuccess } from '@/types/api.d';

export interface SystemLog {
  _id: string;
  createdAt: string;
  level: 'info' | 'warn' | 'error';
  method: string;
  path: string;
  status: number;
  durationMs: number;
  message: string;
}

export interface SystemMetrics {
  windowMinutes: number;
  requestCount: number;
  errorCount: number;
  errorRatePercent: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
  memoryMb: number;
  uptimeSeconds: number;
}

export interface SystemAlert {
  _id: string;
  code: string;
  message: string;
  value: number;
  threshold: number;
  acknowledgedAt: string | null;
  updatedAt: string;
}

export interface MonitorThresholds {
  errorRatePercent: number;
  maxP95LatencyMs: number;
  maxMemoryMb: number;
  updatedAt: string | null;
}

export interface AuditEntry {
  _id?: string;
  action: string;
  targetType: string;
  targetId: string;
  actor?: { email?: string; fullName?: string } | null;
  createdAt: string;
  meta?: Record<string, unknown>;
}

export type LogFilters = { page?: number; limit?: number; level?: 'info' | 'warn' | 'error'; from?: string; to?: string };

async function get<T>(url: string, params?: Record<string, unknown>): Promise<T> {
  const { data } = await request.get<ApiSuccess<T>>(url, { params });
  return data.data;
}

export const getSystemHealth = () => get<{ status: string; database: string; uptimeSeconds: number }>(ENDPOINTS.systemMonitor.health);
export const getSystemMetrics = () => get<SystemMetrics>(ENDPOINTS.systemMonitor.metrics);
export const getSystemAlerts = () => get<SystemAlert[]>(ENDPOINTS.systemMonitor.alerts);
export const getMonitorThresholds = () => get<MonitorThresholds>(ENDPOINTS.systemMonitor.thresholds);

export async function getSystemLogs(filters: LogFilters) {
  const { data } = await request.get<ApiSuccess<SystemLog[]>>(ENDPOINTS.systemMonitor.logs, { params: filters });
  return { items: data.data, meta: data.meta as ApiMeta };
}

export async function getAuditEntries(configOnly: boolean, filters: LogFilters) {
  const url = configOnly ? ENDPOINTS.systemMonitor.configHistory : ENDPOINTS.systemMonitor.auditLogs;
  const { data } = await request.get<ApiSuccess<AuditEntry[]>>(url, { params: filters });
  return { items: data.data, meta: data.meta as ApiMeta };
}

export async function saveMonitorThresholds(input: Omit<MonitorThresholds, 'updatedAt'>) {
  const { data } = await request.put<ApiSuccess<MonitorThresholds>>(ENDPOINTS.systemMonitor.thresholds, input);
  return data.data;
}

export async function acknowledgeSystemAlert(id: string) {
  const { data } = await request.patch<ApiSuccess<SystemAlert>>(ENDPOINTS.systemMonitor.acknowledge(id));
  return data.data;
}

export async function exportSystemLogs(filters: LogFilters) {
  const { data } = await request.get<Blob>(ENDPOINTS.systemMonitor.exportLogs, { params: filters, responseType: 'blob' });
  return data;
}
