import { PATHS } from '@/routes/paths';

const LEGACY_STUDENT_PATH_MAP: Record<string, string> = {
  '/planning': PATHS.student.planner,
  '/planner': PATHS.student.planner,
  '/risk': PATHS.student.riskItems,
  '/risk-items': PATHS.student.riskItems,
  '/mastery': PATHS.student.mastery,
  '/practice': PATHS.student.practice,
  '/practice-hub': PATHS.student.practiceHub,
  '/courses': PATHS.student.courses,
  '/today': PATHS.student.today,
  '/goal-roadmap': PATHS.student.goalRoadmap,
  '/learning-roadmap': PATHS.student.learningRoadmap,
  '/flashcards': PATHS.student.flashcardReview,
  '/flashcard-review': PATHS.student.flashcardReview,
  '/wrong-items': PATHS.student.wrongItems,
  '/notifications': PATHS.student.notifications,
  '/ai-assist': PATHS.student.aiAssist,
  '/my-documents': PATHS.student.myDocuments,
};

const VALID_STATIC_PATHS = new Set<string>(
  [...Object.values(PATHS.student), ...Object.values(PATHS.admin)].filter(
    (v): v is string => typeof v === 'string',
  ),
);

const VALID_DYNAMIC_PREFIXES = ['/student/courses/', '/student/practice-result/', '/student/lessons/'];

function splitPathSuffix(url: string): { pathname: string; suffix: string } {
  const qIdx = url.indexOf('?');
  const hIdx = url.indexOf('#');
  const cut = qIdx === -1 ? hIdx : hIdx === -1 ? qIdx : Math.min(qIdx, hIdx);
  if (cut === -1) return { pathname: url, suffix: '' };
  return { pathname: url.slice(0, cut), suffix: url.slice(cut) };
}

/**
 * Normalizes legacy notification links (e.g. `/planning` -> `/student/planner`) and blocks
 * unknown or cross-role routes so clicking a notification never lands on 404 or 403.
 */
export function resolveNotificationLink(rawLink: string | null | undefined, role?: string): string | null {
  if (!rawLink) return null;
  const trimmed = rawLink.trim();
  if (!trimmed.startsWith('/')) return null;

  const { pathname, suffix } = splitPathSuffix(trimmed);
  const cleanPath = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;

  let normalizedPath = LEGACY_STUDENT_PATH_MAP[cleanPath] ?? cleanPath;
  if (normalizedPath.startsWith('/lessons/')) {
    normalizedPath = `/student${normalizedPath}`;
  }

  const isKnownRoute =
    VALID_STATIC_PATHS.has(normalizedPath) ||
    VALID_DYNAMIC_PREFIXES.some((prefix) => normalizedPath.startsWith(prefix) && normalizedPath.length > prefix.length);

  if (!isKnownRoute) return null;
  if (role === 'admin' && normalizedPath.startsWith('/student')) return null;
  if (role === 'student' && normalizedPath.startsWith('/admin')) return null;

  return `${normalizedPath}${suffix}`;
}
