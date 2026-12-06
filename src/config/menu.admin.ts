import {
  Bell,
  BookMarked,
  Database,
  FileBarChart,
  FileCheck2,
  FileText,
  Home,
  LayoutList,
  LayoutTemplate,
  LifeBuoy,
  ListChecks,
  Monitor,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';

import type { MenuGroup } from '@/layouts/types';
import { PATHS } from '@/routes/paths';

export const adminMenu: MenuGroup[] = [
  {
    items: [{ label: 'Trang chủ', labelEn: 'Home', icon: Home, path: PATHS.admin.root, roles: ['admin'] }],
  },
  {
    label: 'Nội dung học', labelEn: 'Learning content',
    items: [
      { label: 'Môn học', labelEn: 'Courses', icon: Settings, path: PATHS.admin.subjectCatalog, roles: ['admin'] },
      { label: 'Kho tri thức', labelEn: 'Knowledge library', icon: LayoutList, path: PATHS.admin.knowledgeItems, roles: ['admin'] },
      { label: 'Tài liệu nguồn', labelEn: 'Source materials', icon: FileText, path: PATHS.admin.assetItems, roles: ['admin'] },
      {
        label: 'Ngân hàng nội dung', labelEn: 'Content bank',
        icon: BookMarked,
        roles: ['admin'],
        children: [
          { label: 'Câu hỏi', labelEn: 'Questions', path: PATHS.admin.questions, roles: ['admin'] },
          { label: 'Thẻ ghi nhớ', labelEn: 'Flashcards', path: PATHS.admin.flashcardItems, roles: ['admin'] },
          { label: 'Báo lỗi từ sinh viên', labelEn: 'Student issue reports', path: PATHS.admin.questionIssueReports, roles: ['admin'] },
        ],
      },
      {
        label: 'Lộ trình mẫu', labelEn: 'Roadmap templates',
        icon: LayoutTemplate,
        roles: ['admin'],
        children: [
          { label: 'Lộ trình', labelEn: 'Roadmaps', path: PATHS.admin.planTemplateItems, roles: ['admin'] },
          { label: 'Thư viện bài học', labelEn: 'Lesson library', path: PATHS.admin.lessonItems, roles: ['admin'] },
        ],
      },
    ],
  },
  {
    label: 'Đánh giá', labelEn: 'Assessment',
    items: [
      { label: 'Cấu hình đề bài', labelEn: 'Exam configuration', icon: ListChecks, path: PATHS.admin.examConfigs, roles: ['admin'] },
      { label: 'Rubric chấm tự luận', labelEn: 'Essay grading rubrics', icon: FileCheck2, path: PATHS.admin.rubrics, roles: ['admin'] },
    ],
  },
  {
    label: 'Người học và vận hành', labelEn: 'Learners & operations',
    items: [
      { label: 'Giám sát', labelEn: 'Monitoring', icon: Monitor, path: PATHS.admin.monitoringItems, roles: ['admin'] },
      { label: 'Hệ thống và nhật ký', labelEn: 'System & logs', icon: Monitor, path: PATHS.admin.systemMonitor, roles: ['admin'] },
      { label: 'Báo cáo', labelEn: 'Reports', icon: FileBarChart, path: PATHS.admin.reportItems, roles: ['admin'] },
      { label: 'Báo cáo quản trị', labelEn: 'Admin analytics', icon: FileBarChart, path: PATHS.admin.adminAnalytics, roles: ['admin'] },
      { label: 'Dữ liệu', labelEn: 'Data', icon: Database, path: PATHS.admin.dataRetentionItems, roles: ['admin'] },
      { label: 'Sao lưu và lưu giữ', labelEn: 'Backup & retention', icon: Database, path: PATHS.admin.dataOps, roles: ['admin'] },
      { label: 'Thông báo', labelEn: 'Notifications', icon: Bell, path: PATHS.admin.notificationItems, roles: ['admin'] },
      {
        label: 'Hỗ trợ', labelEn: 'Support',
        icon: LifeBuoy,
        roles: ['admin'],
        children: [
          { label: 'Yêu cầu hỗ trợ', labelEn: 'Support requests', path: PATHS.admin.supportItems, roles: ['admin'] },
          { label: 'Sự cố từ sinh viên', labelEn: 'Student incidents', path: PATHS.admin.adminReportItems, roles: ['admin'] },
          { label: 'Đánh giá từ sinh viên', labelEn: 'Student reviews', path: PATHS.admin.reviewItems, roles: ['admin'] },
        ],
      },
    ],
  },
  {
    label: 'Hệ thống', labelEn: 'System',
    items: [
      {
        label: 'Tài khoản và phân quyền', labelEn: 'Accounts & permissions',
        icon: Users,
        roles: ['admin'],
        children: [
          { label: 'Tài khoản', labelEn: 'Accounts', path: PATHS.admin.accountItems, roles: ['admin'] },
          { label: 'Vai trò', labelEn: 'Roles', path: PATHS.admin.rbacItems, roles: ['admin'] },
        ],
      },
      {
        label: 'Cấu hình hệ thống', labelEn: 'System configuration',
        icon: ShieldCheck,
        roles: ['admin'],
        children: [
          { label: 'Quy tắc', labelEn: 'Rules', path: PATHS.admin.businessRuleItems, roles: ['admin'] },
          { label: 'Ngưỡng cảnh báo', labelEn: 'Alert thresholds', path: PATHS.admin.riskItems, roles: ['admin'] },
          { label: 'Dịch vụ AI', labelEn: 'AI services', path: PATHS.admin.aiConfig, roles: ['admin'] },
          { label: 'Thống kê AI', labelEn: 'AI analytics', path: PATHS.admin.aiAnalytics, roles: ['admin'] },
          { label: 'Báo cáo và chỉ mục AI', labelEn: 'AI reports & indexing', path: PATHS.admin.aiOperations, roles: ['admin'] },
        ],
      },
    ],
  },
];
