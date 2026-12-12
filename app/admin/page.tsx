import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { LOCALE_COOKIE, LOCALE_TAGS, parseLocale, tk, translator } from '@/lib/i18n';
import { notFound } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { isAdminUser } from '@/lib/auth/admin';
import { getD1Database } from '@/lib/db/d1';
import { loadAdminRawData, loadCustomerRawData } from '@/lib/db/adminRepository';
import { buildCustomerMetrics, type CustomerMetrics } from '@/lib/admin/customers';
import { parseAdminTab } from '@/lib/admin/tabs';
import { listFeedbackForAdmin, type AdminFeedbackItem } from '@/lib/db/feedbackRepository';
import type { D1DatabaseLike } from '@/lib/db/d1';
import {
  ACTIVITY_LOOKBACK_DAYS,
  buildAdminDashboard,
  DAY_MS,
  dayKey,
} from '@/lib/admin/metrics';
import AdminDashboard from '@/components/admin/AdminDashboard';
import { cached } from '@/lib/server/sharedCache';

/**
 * The activity aggregates scan every user's study tables (tens of thousands of D1 rows), and the
 * overview refreshes itself every minute for the online count. They are rebuilt at most every
 * ten minutes; customers and online presence (small tables) stay live.
 */
const ADMIN_STATS_TTL_MS = 10 * 60_000;

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Admin',
  robots: { index: false, follow: false, nocache: true },
};

/** Loaded apart from the metrics so a missing 0003 migration only empties this section. */
async function loadFeedback(db: D1DatabaseLike): Promise<{ feedback: AdminFeedbackItem[] | null; feedbackError?: string }> {
  try {
    return { feedback: await listFeedbackForAdmin(db) };
  } catch (err) {
    console.error('admin feedback load error:', err);
    const msg = err instanceof Error ? err.message : '';
    return {
      feedback: null,
      feedbackError: msg.includes('no such table')
        ? tk('The feedback table is missing. Apply migration 0003_feedback.sql with wrangler d1 migrations apply chess-compass-db.')
        : tk('Could not load feedback.'),
    };
  }
}

async function loadCustomers(db: D1DatabaseLike, now: number): Promise<CustomerMetrics | null> {
  try {
    return buildCustomerMetrics(await loadCustomerRawData(db, dayKey(now - 60 * DAY_MS)), { now });
  } catch (err) {
    console.error('admin customers load error:', err);
    return null;
  }
}

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ tab?: string | string[] }> }) {
  const tab = parseAdminTab((await searchParams).tab);
  const user = await getCurrentUser();
  if (!isAdminUser(user)) notFound();
  const locale = parseLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  const lang = { t: translator(locale), tag: LOCALE_TAGS[locale] };

  const db = await getD1Database();
  if (!db) {
    return (
      <AdminDashboard
        data={null}
        customers={null}
        tab={tab}
        adminEmail={user!.email}
        error={tk('Database unavailable')}
        feedback={null}
        {...lang}
      />
    );
  }

  const now = Date.now();
  const feedbackProps = await loadFeedback(db);
  const customers = await loadCustomers(db, now);
  try {
    const raw = await cached(`admin:raw:v1:${Math.floor(now / ADMIN_STATS_TTL_MS)}`, ADMIN_STATS_TTL_MS, () =>
      loadAdminRawData(db, now - ACTIVITY_LOOKBACK_DAYS * DAY_MS)
    );
    return (
      <AdminDashboard
        data={buildAdminDashboard(raw, { now })}
        customers={customers}
        tab={tab}
        adminEmail={user!.email}
        {...feedbackProps}
        {...lang}
      />
    );
  } catch (err) {
    console.error('admin dashboard load error:', err);
    const msg = err instanceof Error ? err.message : '';
    const isMissingSchema =
      msg.includes('no such table') || msg.includes('no such column');
    return (
      <AdminDashboard
        data={null}
        customers={customers}
        tab={tab}
        adminEmail={user!.email}
        {...feedbackProps}
        error={
          isMissingSchema
            ? tk('Database schema is missing migration 0001_user_ownership.sql. Run wrangler d1 migrations apply chess-compass-db --remote (or --local) to initialize users and user_id columns.')
            : tk('Could not load metrics')
        }
        {...lang}
      />
    );
  }
}
