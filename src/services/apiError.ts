import axios from 'axios';
import type { ApiErrorBody } from '@/types/api.d';

export class ApiError extends Error {
  code: string;
  status?: number;
  fieldErrors: ApiErrorBody['errors'];

  constructor(message: string, code: string, status?: number, fieldErrors: ApiErrorBody['errors'] = []) {
    super(message);
    this.code = code;
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

/** Normalizes any thrown error (axios or otherwise) into an ApiError for uniform handling. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (axios.isAxiosError(error)) {
    const body = error.response?.data as ApiErrorBody | undefined;
    return new ApiError(
      body?.message ?? error.message ?? 'Unexpected error',
      body?.code ?? 'NETWORK_ERROR',
      error.response?.status,
      body?.errors ?? [],
    );
  }
  return new ApiError(error instanceof Error ? error.message : 'Unexpected error', 'UNKNOWN_ERROR');
}

/** Vietnamese labels for the field names most often flagged by backend Zod validation (`path`).
 * Unknown fields fall back to their raw key so a field nobody's labeled yet still shows up instead
 * of silently disappearing — extend this as more mismatches like this surface. */
const FIELD_LABELS: Record<string, string> = {
  concept: 'Môn học',
  title: 'Tên',
  name: 'Tên',
  deadline: 'Hạn ôn thi',
  startDate: 'Ngày bắt đầu',
  examName: 'Tên kỳ thi',
  targetScore: 'Điểm mong muốn',
  minutesPerDay: 'Số phút/ngày',
  studyDays: 'Số ngày ôn',
  examScope: 'Phạm vi kiến thức thi',
  examFormat: 'Hình thức thi',
  selfReportedScore: 'Điểm tự đánh giá',
};

/**
 * Turns any thrown error into a message fit to show the user. Every backend Zod validation
 * failure carries the *same* generic top-level message ("Validation failed" — see
 * backend_navilearn/src/middlewares/validate.js) regardless of which field was wrong; the actual
 * per-field detail lives in `fieldErrors` and was never read anywhere before this. Prefer that
 * detail; fall back to `fallback` only when the server gave none (network error, 500, etc.).
 */
export function describeApiError(error: unknown, fallback: string): string {
  const apiError = toApiError(error);
  if (apiError.fieldErrors?.length) {
    return apiError.fieldErrors
      .map((e) => (e.field ? `${FIELD_LABELS[e.field] ?? e.field}: ${e.message}` : e.message))
      .join('; ');
  }
  return apiError.code === 'VALIDATION_ERROR' ? fallback : apiError.message || fallback;
}
