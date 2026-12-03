/**
 * Centralized Backend-code -> Vietnamese UI-label mappings.
 * Keep backend enum/code values untouched for API requests/responses; use these helpers
 * strictly for rendering friendly Vietnamese labels in filters, badges, and tables.
 */

export interface LabeledOption {
  value: string;
  label: string;
}

export const QUESTION_TYPE_LABELS: Record<string, string> = {
  mcq: 'Trắc nghiệm',
  true_false: 'Đúng / Sai',
  essay: 'Tự luận',
};

export const DIFFICULTY_LABELS: Record<string, string> = {
  easy: 'Dễ',
  medium: 'Trung bình',
  hard: 'Khó',
};

export const ARCHIVE_STATUS_LABELS: Record<string, string> = {
  active: 'Đang hoạt động',
  inactive: 'Ngừng hoạt động',
  archived: 'Đã lưu trữ',
  draft: 'Bản nháp',
  published: 'Đã xuất bản',
};

export const ISSUE_STATUS_LABELS: Record<string, string> = {
  open: 'Đang mở',
  in_progress: 'Đang xử lý',
  resolved: 'Đã xử lý',
  closed: 'Đã đóng',
  pending: 'Chờ xử lý',
};

export const USER_ROLE_LABELS: Record<string, string> = {
  student: 'Học sinh',
  admin: 'Quản trị viên',
};

const ALL_ENUM_LABELS: Record<string, string> = {
  ...QUESTION_TYPE_LABELS,
  ...DIFFICULTY_LABELS,
  ...ARCHIVE_STATUS_LABELS,
  ...ISSUE_STATUS_LABELS,
  ...USER_ROLE_LABELS,
};

/** Returns a friendly Vietnamese label for a backend enum code, falling back to the code itself. */
export function getEnumLabel(code: string, customMap?: Record<string, string>): string {
  if (customMap && code in customMap) return customMap[code];
  if (code in ALL_ENUM_LABELS) return ALL_ENUM_LABELS[code];
  return code;
}

/** Converts an array of backend enum codes into `{ value, label }` options for filters/selects. */
export function toLabeledOptions(
  codes: readonly string[],
  customMap?: Record<string, string>,
): LabeledOption[] {
  return codes.map((code) => ({
    value: code,
    label: getEnumLabel(code, customMap),
  }));
}
