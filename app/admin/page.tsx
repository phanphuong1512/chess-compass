import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { isAdminUser } from '@/lib/auth/admin';
import { getD1Database } from '@/lib/db/d1';
import { loadAdminRawData } from '@/lib/db/adminRepository';
import {
  ACTIVITY_LOOKBACK_DAYS,
  buildAdminDashboard,
  DAY_MS,
} from '@/lib/admin/metrics';
import AdminDashboard from '@/components/admin/AdminDashboard';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Admin',
  robots: { index: false, follow: false, nocache: true },
};

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!isAdminUser(user)) notFound();

  const db = await getD1Database();
  if (!db) {
    return (
      <AdminDashboard
        data={null}
        adminEmail={user!.email}
        error="Database unavailable"
      />
    );
  }

  const now = Date.now();
  try {
    const raw = await loadAdminRawData(db, now - ACTIVITY_LOOKBACK_DAYS * DAY_MS);
    return (
      <AdminDashboard
        data={buildAdminDashboard(raw, { now })}
        adminEmail={user!.email}
      />
    );
  } catch (err) {
    console.error('admin dashboard load error:', err);
    return (
      <AdminDashboard
        data={null}
        adminEmail={user!.email}
        error="Could not load metrics"
      />
    );
  }
}
