import { tk } from '@/lib/i18n';

/** Admin dashboard pages, in sidebar order. Labels are translation keys. */
export const ADMIN_TABS = [
  { id: 'overview', label: tk('Overview') },
  { id: 'improve', label: tk('What to improve') },
  { id: 'customers', label: tk('Customers') },
  { id: 'revenue', label: tk('Revenue') },
  { id: 'engagement', label: tk('Engagement') },
  { id: 'feedback', label: tk('Feedback') },
] as const;

export type AdminTab = (typeof ADMIN_TABS)[number]['id'];

export function parseAdminTab(value: string | string[] | undefined): AdminTab {
  const v = Array.isArray(value) ? value[0] : value;
  return ADMIN_TABS.some((x) => x.id === v) ? (v as AdminTab) : 'overview';
}
