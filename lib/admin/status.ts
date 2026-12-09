import { tk } from '@/lib/i18n';
import type { AdminUserStatus } from './metrics';

/** Display metadata for admin user statuses (label and hint are translation keys). */
export const STATUS_META: Record<AdminUserStatus, { label: string; dot: string; hint: string }> = {
  new: { label: tk('New'), dot: 'bg-ink', hint: tk('Signed up in the last 7 days') },
  active: { label: tk('Active'), dot: 'bg-win', hint: tk('Active in the last 7 days') },
  'at-risk': { label: tk('At risk'), dot: 'bg-warn', hint: tk('Last active 7–30 days ago') },
  dormant: { label: tk('Dormant'), dot: 'bg-loss', hint: tk('No activity for 30+ days') },
};

export const STATUS_ORDER: AdminUserStatus[] = ['new', 'active', 'at-risk', 'dormant'];
