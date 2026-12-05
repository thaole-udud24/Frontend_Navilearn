import type { LucideIcon } from 'lucide-react';

export interface MenuItem {
  label: string;
  labelEn: string;
  icon?: LucideIcon;
  path?: string;
  roles: Array<'student' | 'admin'>;
  children?: MenuItem[];
}

export interface MenuGroup {
  label?: string;
  labelEn?: string;
  items: MenuItem[];
}

export function menuLabel(entry: { label?: string; labelEn?: string }, english: boolean) {
  return (english ? entry.labelEn ?? entry.label : entry.label) ?? '';
}
