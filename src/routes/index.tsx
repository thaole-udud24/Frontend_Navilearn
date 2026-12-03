import { createBrowserRouter } from 'react-router-dom';
import NotFound from '@/pages/exception/404';
import RouteError from '@/pages/exception/RouteError';
import { StudentLayout } from '@/layouts/StudentLayout';
import { StudentAppShellLayout } from '@/layouts/StudentAppShellLayout';
import { AdminAppShellLayout } from '@/layouts/AdminAppShellLayout';
import { AuthLayout } from '@/layouts/AuthLayout';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { GuestRoute } from '@/routes/GuestRoute';
import LandingPage from '@/pages/landing/LandingPage';
import { PATHS } from '@/routes/paths';
import { ROLES } from '@/constants/enums';
import { exceptionRoutes, guestAuthRoutes } from '@/routes/authRoutes';
import {
  studentComingSoonRoutes,
  studentIndexRoute,
  studentLegacyRoutes,
  studentShellRoutes,
} from '@/routes/studentRoutes';
import { adminIndexRoute, adminLegacyRoutes, adminNewRoutes, adminShellRoutes } from '@/routes/adminRoutes';

// A page that throws while rendering gets this instead of the router's default error page, and
// inside a shell layout it replaces only the page — the sidebar and header stay.
const withErrorElement = <T extends object>(routes: T[]) =>
  routes.map((route) => ({ ...route, errorElement: <RouteError /> }));

// Every link in the app resolves through PATHS, never a raw string.
export const router = createBrowserRouter([
  { path: '/', element: <LandingPage /> },
  {
    element: <AuthLayout />,
    children: [{ element: <GuestRoute />, children: guestAuthRoutes }, ...exceptionRoutes],
  },
  {
    element: <ProtectedRoute allow={[ROLES.STUDENT]} />,
    children: [
      {
        path: PATHS.student.root,
        children: [
          studentIndexRoute,
          ...withErrorElement(studentComingSoonRoutes),
          { element: <StudentAppShellLayout />, children: withErrorElement(studentShellRoutes) },
          { element: <StudentLayout />, children: studentLegacyRoutes },
        ],
      },
    ],
  },
  {
    element: <ProtectedRoute allow={[ROLES.ADMIN]} />,
    children: [
      {
        path: PATHS.admin.root,
        children: [
          adminIndexRoute,
          ...withErrorElement(adminNewRoutes),
          { element: <AdminAppShellLayout />, children: withErrorElement([...adminShellRoutes, ...adminLegacyRoutes]) },
        ],
      },
    ],
  },
  { path: '*', element: <NotFound /> },
]);
