import { request } from '@/utils/request';
import { ENDPOINTS } from '@/services/endpoints';
import type { ApiSuccess } from '@/types/api.d';

export interface AnalyticsFilters { from: string; to: string; subjectId?: string }
export interface AnalyticsSnapshot {
  filters: AnalyticsFilters;
  generatedAt: string;
  timezone: string;
  users: { byRole: Record<string, number>; registrations: number; activeUsers: number; scope: string };
  subjects: { enrollments: number; bySubject: { subjectId: string | null; name: string; enrollments: number }[]; personalDocuments: number; sharedDocuments: number };
  assessments: { totalAttempts: number; passed: number; averageScore: number; byKind: { kind: string; attempts: number; passRate: number; averageScore: number }[]; byDay: { date: string; attempts: number }[] };
  mastery: { asOfCurrent: boolean; total: number; averageScore: number; distribution: Record<string, number> };
  support: { feedbackReports: number; aiAnswerReports: number; questionIssueReports: number; scope: string };
  risk?: { firstRecordedDay: string | null; latest: { day: string; atRiskStudents: number; scannedStudents: number; failedStudents: number } | null;
    days: { day: string; atRiskStudents: number; scannedStudents: number; failedStudents: number }[];
    byTypeStudentDays: Record<string, number>; partialDays: number; scope: string; source: string };
}
export type ComparisonMetric = 'registrations' | 'activeUsers' | 'subjectEnrollments' | 'documentUploads' | 'assessmentAttempts' | 'feedbackReports';
export interface ComparisonQuery { from1: string; to1: string; from2: string; to2: string; metric: ComparisonMetric; subjectId?: string }
export interface ComparisonResult { metric: ComparisonMetric; periods: { from: string; to: string; value: number }[]; difference: number; percentChange: number | null; scope: string }
export interface SavedAnalyticsReport { _id: string; title: string; createdAt: string; createdBy: string; filters: AnalyticsFilters; snapshot?: AnalyticsSnapshot }

export async function listAnalyticsSubjects(): Promise<{ _id: string; name: string }[]> {
  const { data } = await request.get<ApiSuccess<{ _id: string; name: string }[]>>(ENDPOINTS.adminAnalytics.subjects);
  return data.data;
}
export async function getAnalyticsSnapshot(filters: AnalyticsFilters): Promise<AnalyticsSnapshot> {
  const { data } = await request.get<ApiSuccess<AnalyticsSnapshot>>(ENDPOINTS.adminAnalytics.snapshot, { params: filters });
  return data.data;
}
export async function compareAnalytics(query: ComparisonQuery): Promise<ComparisonResult> {
  const { data } = await request.get<ApiSuccess<ComparisonResult>>(ENDPOINTS.adminAnalytics.compare, { params: query });
  return data.data;
}
export async function createAnalyticsReport(title: string, filters: AnalyticsFilters): Promise<SavedAnalyticsReport> {
  const { data } = await request.post<ApiSuccess<SavedAnalyticsReport>>(ENDPOINTS.adminAnalytics.reports, { title, ...filters });
  return data.data;
}
export async function listAnalyticsReports(page: number): Promise<ApiSuccess<SavedAnalyticsReport[]>> {
  const { data } = await request.get<ApiSuccess<SavedAnalyticsReport[]>>(ENDPOINTS.adminAnalytics.reports, { params: { page, limit: 10 } });
  return data;
}
export async function getAnalyticsReport(id: string): Promise<SavedAnalyticsReport> {
  const { data } = await request.get<ApiSuccess<SavedAnalyticsReport>>(ENDPOINTS.adminAnalytics.report(id));
  return data.data;
}
export async function deleteAnalyticsReport(id: string): Promise<void> {
  await request.delete(ENDPOINTS.adminAnalytics.report(id));
}
export async function exportAnalyticsReport(id: string, format: 'xlsx' | 'pdf'): Promise<Blob> {
  const { data } = await request.get<Blob>(ENDPOINTS.adminAnalytics.export(id), { params: { format }, responseType: 'blob' });
  return data;
}
