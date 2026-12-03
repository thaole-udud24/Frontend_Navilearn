import { createElement } from 'react';
import { Navigate } from 'react-router-dom';
import { lazyRoute } from '@/routes/lazyRoute';
import StudentDashboard from '@/pages/student/Dashboard';

// The real dashboard brings its own full AppShell (sidebar + header), so it must render as a
// sibling of StudentLayout, not nested inside its antd Sider — see routes/index.tsx.
//
// Every other student page is route-level code-split (lazyRoute → React.lazy + Suspense): each
// page's JS now only downloads when that route is actually visited, instead of every student page
// shipping in the one entry chunk on every login. The dashboard itself stays eager since it's the
// first thing a student sees — no benefit to adding a fetch waterfall there.
export const studentIndexRoute = { index: true, element: createElement(StudentDashboard) };

// Sidebar links whose real feature isn't built yet. These also render as AppShell siblings (not
// under the legacy StudentLayout) so clicking them stays on the new design instead of jumping to
// the old antd shell. Swap each entry for its real page, under the same path, once it ships.
export const studentComingSoonRoutes = [
  { path: 'learning-reports', element: lazyRoute(() => import('@/pages/student/LearningReports')) },
  { path: 'courses', element: lazyRoute(() => import('@/pages/student/Courses')) },
  { path: 'knowledge-map', element: lazyRoute(() => import('@/pages/student/KnowledgeMap')) },
  // "Cấu trúc kiến thức" merged into "Bản đồ tri thức" (?mode=tree) — redirect old bookmarks.
  { path: 'knowledge-structure', element: createElement(Navigate, { to: '/student/knowledge-map?mode=tree', replace: true }) },
  { path: 'practice-hub', element: lazyRoute(() => import('@/pages/student/PracticeHub')) },
  { path: 'practice', element: lazyRoute(() => import('@/pages/student/Practice')) },
  { path: 'practice-result/:attemptId', element: lazyRoute(() => import('@/pages/student/PracticeResult')) },
  { path: 'wrong-items', element: lazyRoute(() => import('@/pages/student/WrongItems')) },
  { path: 'flashcard-review', element: lazyRoute(() => import('@/pages/student/FlashcardReview')) },
  { path: 'assessment', element: lazyRoute(() => import('@/pages/student/Assessment')) },
  { path: 'mastery', element: lazyRoute(() => import('@/pages/student/Mastery')) },
  { path: 'planner', element: lazyRoute(() => import('@/pages/student/Planner')) },
  { path: 'learning-roadmap', element: lazyRoute(() => import('@/pages/student/LearningRoadmap')) },
  { path: 'lessons/:planId/:sessionId', element: lazyRoute(() => import('@/pages/student/LessonPlayer')) },
  { path: 'goal-roadmap', element: createElement(Navigate, { to: '/student/learning-roadmap', replace: true }) },
  { path: 'today', element: lazyRoute(() => import('@/pages/student/Today')) },
  { path: 'resources', element: lazyRoute(() => import('@/pages/student/Resources')) },
  { path: 'my-documents', element: lazyRoute(() => import('@/pages/student/MyDocuments')) },
  // "Thư viện đề thi" merged into "Bài kiểm tra và thi thử" (tab "Thư viện đề") — redirect old bookmarks.
  { path: 'exam-library', element: createElement(Navigate, { to: '/student/assessment?tab=library', replace: true }) },
  { path: 'course-resources', element: lazyRoute(() => import('@/pages/student/CourseResources')) },
  { path: 'ai-assist', element: lazyRoute(() => import('@/pages/student/AiAssist')) },
  { path: 'notifications', element: lazyRoute(() => import('@/pages/student/Notifications')) },
  { path: 'settings', element: lazyRoute(() => import('@/pages/accounts/account/Student')) },
  { path: 'risk-items', element: lazyRoute(() => import('@/pages/planning/risk/Student')) },
  { path: 'support-items', element: lazyRoute(() => import('@/pages/ops/support/Student')) },
  { path: 'report-issue', element: lazyRoute(() => import('@/pages/ops/admin-report/Student')) },
  { path: 'reviews', element: lazyRoute(() => import('@/pages/content/review/Student')) },
];

// Pages that only provide their content: StudentAppShellLayout supplies the sidebar, header and sign-out.
export const studentShellRoutes = [
  { path: 'profile', element: lazyRoute(() => import('@/pages/accounts/account/Student/Profile')) },
  { path: 'change-password', element: lazyRoute(() => import('@/pages/accounts/account/Student/ChangePassword')) },
];
