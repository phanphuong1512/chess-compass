import type { AdminUserStatus } from './metrics';

/** Display metadata for admin user statuses; shared by server and client components. */
export const STATUS_META: Record<AdminUserStatus, { label: string; dot: string; hint: string }> = {
  new: { label: 'New', dot: 'bg-ink', hint: 'Signed up in the last 7 days' },
  active: { label: 'Active', dot: 'bg-win', hint: 'Active in the last 7 days' },
  'at-risk': { label: 'At risk', dot: 'bg-warn', hint: 'Last active 7–30 days ago' },
  dormant: { label: 'Dormant', dot: 'bg-loss', hint: 'No activity for 30+ days' },
};

export const STATUS_ORDER: AdminUserStatus[] = ['new', 'active', 'at-risk', 'dormant'];
