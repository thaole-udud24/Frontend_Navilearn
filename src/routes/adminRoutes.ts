import { createElement } from 'react';
import { lazyRoute } from '@/routes/lazyRoute';
import AdminDashboard from '@/pages/admin/Dashboard';

// The dashboard and the new QBK/ACF screens bring their own full AppShell (dark-navy sidebar +
// header), so they must render as AdminLayout siblings, not nested inside its antd Sider — same
// pattern as routes/studentRoutes.ts.
//
// Every other admin page is route-level code-split (lazyRoute → React.lazy + Suspense): each
// page's JS now only downloads when that route is actually visited, instead of all ~30 admin
// pages shipping in the one entry chunk on every login. The dashboard itself stays eager since
// it's the first thing an admin sees — no benefit to adding a fetch waterfall there.
export const adminIndexRoute = { index: true, element: createElement(AdminDashboard) };

export const adminNewRoutes = [
  { path: 'account-items', element: lazyRoute(() => import('@/pages/accounts/account/Admin')) },
  { path: 'questions', element: lazyRoute(() => import('@/pages/admin/QuestionBankAdmin')) },
  { path: 'questions/issue-reports', element: lazyRoute(() => import('@/pages/admin/IssueReportsAdmin')) },
  { path: 'exam-configs', element: lazyRoute(() => import('@/pages/admin/AssessmentConfigAdmin')) },
  { path: 'exam-configs/rubrics', element: lazyRoute(() => import('@/pages/admin/RubricAdmin')) },
  { path: 'business-rule-items', element: lazyRoute(() => import('@/pages/admin/BusinessRuleAdmin')) },
  { path: 'knowledge-items', element: lazyRoute(() => import('@/pages/content/knowledge/Admin')) },
  { path: 'risk-items', element: lazyRoute(() => import('@/pages/planning/risk/Admin')) },
  { path: 'monitoring-items', element: lazyRoute(() => import('@/pages/ops/monitoring/Admin')) },
  { path: 'data-retention-items', element: lazyRoute(() => import('@/pages/ops/data-retention/Admin')) },
  { path: 'report-items', element: lazyRoute(() => import('@/pages/ops/report/Admin')) },
  { path: 'notification-items', element: lazyRoute(() => import('@/pages/ops/notification/Admin')) },
  { path: 'support-items', element: lazyRoute(() => import('@/pages/ops/support/Admin')) },
  { path: 'admin-report-items', element: lazyRoute(() => import('@/pages/ops/admin-report/Admin')) },
  { path: 'review-items', element: lazyRoute(() => import('@/pages/content/review/Admin')) },
  { path: 'plan-template-items', element: lazyRoute(() => import('@/pages/admin/PlanTemplateAdmin')) },
  { path: 'lesson-items', element: lazyRoute(() => import('@/pages/admin/LessonAdmin')) },
  { path: 'flashcard-items', element: lazyRoute(() => import('@/pages/admin/FlashcardAdmin')) },
  { path: 'asset-items', element: lazyRoute(() => import('@/pages/admin/AssetAdmin')) },
  { path: 'ai-config', element: lazyRoute(() => import('@/pages/admin/AiConfigAdmin')) },
  { path: 'ai-analytics', element: lazyRoute(() => import('@/pages/admin/AiAnalyticsAdmin')) },
  { path: 'ai-operations', element: lazyRoute(() => import('@/pages/admin/AiOperationsAdmin')) },
  { path: 'admin-analytics', element: lazyRoute(() => import('@/pages/admin/AdminAnalytics')) },
  { path: 'system-monitor', element: lazyRoute(() => import('@/pages/admin/SystemMonitorAdmin')) },
  { path: 'data-ops', element: lazyRoute(() => import('@/pages/admin/DataOpsAdmin')) },
];

// rbac-items IS linked — menu.admin.ts's "Tài khoản và phân quyền › Vai trò" item points at PATHS.admin.rbacItems.
export const adminLegacyRoutes = [
  { path: 'rbac-items', element: lazyRoute(() => import('@/pages/accounts/rbac/Admin')) },
];

// Pages that only provide their content: AdminAppShellLayout supplies the sidebar, header and sign-out.
export const adminShellRoutes = [
  { path: 'subject-catalog', element: lazyRoute(() => import('@/pages/accounts/subject/Admin')) },
  { path: 'profile', element: lazyRoute(() => import('@/pages/accounts/account/Admin/Profile')) },
  { path: 'change-password', element: lazyRoute(() => import('@/pages/accounts/account/Admin/ChangePassword')) },
  { path: 'faq', element: lazyRoute(() => import('@/pages/accounts/account/Admin/Faq')) },
];
