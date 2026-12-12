import { tk } from '@/lib/i18n';
import type { AdminUserStatus } from './metrics';
import type { AdminPlanStatus, UsageLevel } from './presence';

/** Display metadata for admin user statuses (label and hint are translation keys). */
export const STATUS_META: Record<AdminUserStatus, { label: string; dot: string; hint: string }> = {
  new: { label: tk('New'), dot: 'bg-ink', hint: tk('Signed up in the last 7 days') },
  active: { label: tk('Active'), dot: 'bg-win', hint: tk('Active in the last 7 days') },
  'at-risk': { label: tk('At risk'), dot: 'bg-warn', hint: tk('Last active 7–30 days ago') },
  dormant: { label: tk('Dormant'), dot: 'bg-loss', hint: tk('No activity for 30+ days') },
};

export const STATUS_ORDER: AdminUserStatus[] = ['new', 'active', 'at-risk', 'dormant'];

/** Plan chips in the admin customer table (labels are translation keys). */
export const PLAN_META: Record<AdminPlanStatus, { label: string; chip: string; dot: string }> = {
  premium: { label: tk('Premium'), chip: 'bg-warn/15 text-warn', dot: 'bg-warn' },
  lifetime: { label: tk('Lifetime'), chip: 'bg-ink/15 text-ink', dot: 'bg-ink' },
  expired: { label: tk('Expired'), chip: 'bg-loss/12 text-loss', dot: 'bg-loss' },
  free: { label: tk('Free'), chip: 'bg-fg/8 text-fg-2', dot: 'bg-fg/25' },
};

export const PLAN_ORDER: AdminPlanStatus[] = ['premium', 'lifetime', 'expired', 'free'];

/** Usage levels from visit days in the last 14 days. */
export const USAGE_META: Record<UsageLevel, { label: string; dot: string; hint: string }> = {
  regular: { label: tk('Regular'), dot: 'bg-win', hint: tk('Open on 4+ of the last 14 days') },
  occasional: { label: tk('Occasional'), dot: 'bg-warn', hint: tk('Open on 1–3 of the last 14 days') },
  idle: { label: tk('Idle'), dot: 'bg-fg/25', hint: tk('Not open in the last 14 days') },
};
