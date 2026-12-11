import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { LOCALE_COOKIE, LOCALE_TAGS, parseLocale, tk, translator } from '@/lib/i18n';
import { notFound } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { isAdminUser } from '@/lib/auth/admin';
import { getD1Database } from '@/lib/db/d1';
import { loadAdminRawData } from '@/lib/db/adminRepository';
import { listFeedbackForAdmin, type AdminFeedbackItem } from '@/lib/db/feedbackRepository';
import type { D1DatabaseLike } from '@/lib/db/d1';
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

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!isAdminUser(user)) notFound();
  const locale = parseLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  const lang = { t: translator(locale), tag: LOCALE_TAGS[locale] };

  const db = await getD1Database();
  if (!db) {
    return (
      <AdminDashboard
        data={null}
        adminEmail={user!.email}
        error={tk('Database unavailable')}
        feedback={null}
        {...lang}
      />
    );
  }

  const now = Date.now();
  const feedbackProps = await loadFeedback(db);
  try {
    const raw = await loadAdminRawData(db, now - ACTIVITY_LOOKBACK_DAYS * DAY_MS);
    return (
      <AdminDashboard
        data={buildAdminDashboard(raw, { now })}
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
