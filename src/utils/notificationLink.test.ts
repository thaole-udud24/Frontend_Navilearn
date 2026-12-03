import { describe, expect, it } from 'vitest';
import { resolveNotificationLink } from './notificationLink';

describe('resolveNotificationLink', () => {
  it('maps legacy /planning and /risk links to valid student routes', () => {
    expect(resolveNotificationLink('/planning', 'student')).toBe('/student/planner');
    expect(resolveNotificationLink('/planning?tab=proposals', 'student')).toBe('/student/planner?tab=proposals');
    expect(resolveNotificationLink('/risk', 'student')).toBe('/student/risk-items');
    expect(resolveNotificationLink('/lessons/p1/s1', 'student')).toBe('/student/lessons/p1/s1');
  });

  it('allows valid role-matching routes and dynamic routes', () => {
    expect(resolveNotificationLink('/student/planner', 'student')).toBe('/student/planner');
    expect(resolveNotificationLink('/student/courses/abc123', 'student')).toBe('/student/courses/abc123');
    expect(resolveNotificationLink('/admin/notification-items', 'admin')).toBe('/admin/notification-items');
  });

  it('blocks unknown routes and cross-role links', () => {
    expect(resolveNotificationLink('/does-not-exist', 'student')).toBeNull();
    expect(resolveNotificationLink('/student/planner', 'admin')).toBeNull();
    expect(resolveNotificationLink('/planning', 'admin')).toBeNull();
    expect(resolveNotificationLink('/admin/questions', 'student')).toBeNull();
  });
});
