import {
  AlertTriangle,
  CalendarCheck,
  CheckSquare,
  FileText,
  Home,
  LayoutGrid,
  Layers,
  LifeBuoy,
  Network,
  Percent,
  Star,
  TrendingUp,
  Settings,
  Sparkles,
  GraduationCap,
  Map,
  Target,
  XCircle,
} from 'lucide-react';

import type { MenuGroup } from '@/layouts/types';
import { PATHS } from '@/routes/paths';

export const studentMenu: MenuGroup[] = [
  {
    items: [{ label: 'Trang chủ', labelEn: 'Home', icon: Home, path: PATHS.student.root, roles: ['student'] }],
  },
  {
    label: 'Học tập', labelEn: 'Learning',
    items: [
      { label: 'Môn học của tôi', labelEn: 'My courses', icon: GraduationCap, path: PATHS.student.courses, roles: ['student'] },
      {
        label: 'Mục tiêu ôn thi', labelEn: 'Exam goals',
        icon: Target,
        roles: ['student'],
        children: [
          { label: 'Hôm nay', labelEn: 'Today', icon: CalendarCheck, path: PATHS.student.today, roles: ['student'] },
          { label: 'Lộ trình & mục tiêu', labelEn: 'Roadmap & goals', icon: Map, path: PATHS.student.planner, roles: ['student'] },
        ],
      },
      { label: 'Bản đồ tri thức', labelEn: 'Knowledge map', icon: Network, path: PATHS.student.knowledgeMap, roles: ['student'] },
      { label: 'Tài liệu của tôi', labelEn: 'My documents', icon: FileText, path: PATHS.student.myDocuments, roles: ['student'] },
    ],
  },
  {
    label: 'Luyện tập và đánh giá', labelEn: 'Practice & assessment',
    items: [
      {
        label: 'Luyện tập', labelEn: 'Practice',
        icon: Percent,
        roles: ['student'],
        children: [
          { label: 'Tổng quan', labelEn: 'Overview', icon: Percent, path: PATHS.student.practiceHub, roles: ['student'] },
          { label: 'Trắc nghiệm', labelEn: 'Multiple choice', icon: Percent, path: PATHS.student.practice, roles: ['student'] },
          { label: 'Sổ câu sai', labelEn: 'Mistake notebook', icon: XCircle, path: PATHS.student.wrongItems, roles: ['student'] },
          { label: 'Ôn thẻ ghi nhớ', labelEn: 'Flashcards', icon: Layers, path: PATHS.student.flashcardReview, roles: ['student'] },
        ],
      },
      { label: 'Bài kiểm tra và thi thử', labelEn: 'Tests & mock exams', icon: CheckSquare, path: PATHS.student.assessment, roles: ['student'] },
      { label: 'Mức độ thành thạo', labelEn: 'Mastery', icon: TrendingUp, path: PATHS.student.mastery, roles: ['student'] },
      {
        label: 'Báo cáo học tập', labelEn: 'Learning reports',
        icon: TrendingUp,
        path: PATHS.student.learningReports,
        roles: ['student'],
      },
    ],
  },
  {
    label: 'Tài nguyên', labelEn: 'Resources',
    items: [
      { label: 'Tài liệu học tập', labelEn: 'Study materials', icon: FileText, path: PATHS.student.resources, roles: ['student'] },
      { label: 'Tài nguyên khoá', labelEn: 'Course resources', icon: LayoutGrid, path: PATHS.student.courseResources, roles: ['student'] },
    ],
  },
  {
    label: 'Hỗ trợ', labelEn: 'Support',
    items: [
      { label: 'AI Trợ lý học tập', labelEn: 'AI study assistant', icon: Sparkles, path: PATHS.student.aiAssist, roles: ['student'] },
      {
        label: 'Hỗ trợ & phản hồi', labelEn: 'Support & feedback',
        icon: LifeBuoy,
        roles: ['student'],
        children: [
          { label: 'Cảnh báo rủi ro', labelEn: 'Risk alerts', icon: AlertTriangle, path: PATHS.student.riskItems, roles: ['student'] },
          { label: 'Yêu cầu hỗ trợ', labelEn: 'Support requests', icon: LifeBuoy, path: PATHS.student.supportItems, roles: ['student'] },
          { label: 'Báo cáo sự cố', labelEn: 'Report an issue', icon: FileText, path: PATHS.student.adminReportItems, roles: ['student'] },
          { label: 'Góp ý của tôi', labelEn: 'My feedback', icon: Star, path: PATHS.student.reviewItems, roles: ['student'] },
        ],
      },
      { label: 'Cài đặt', labelEn: 'Settings', icon: Settings, path: PATHS.student.settings, roles: ['student'] },
    ],
  },
];
