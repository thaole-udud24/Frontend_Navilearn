import type { RuleCategory } from '@/services/business-rule/types';

export const CATEGORY_LABEL: Record<RuleCategory, string> = {
  AI: 'Trợ lý AI (BR-15)',
  RISK: 'Cảnh báo rủi ro (BR-17)',
  REVISION: 'Chu kỳ ôn tập (BR-16)',
  MASTERY: 'Năng lực & Trọng số (BR-05, BR-12)',
  GENERAL: 'Chung',
  PLANNING: 'Lập kế hoạch',
};

export const formatRuleValue = (value: unknown): string =>
  typeof value === 'object' && value !== null ? JSON.stringify(value, null, 2) : String(value ?? '');
