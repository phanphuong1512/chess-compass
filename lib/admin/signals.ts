import { tk } from '@/lib/i18n';
import { CTAS, type CtaId, type UsageKind } from '@/lib/usage/events';
import type { CustomerRawData } from './customers';
import { DAY_MS, dayKey, type AdminDashboardData } from './metrics';

/*
 * "What to improve": plain rules over the admin data. Each rule needs a minimum sample, states the figures it
 * rests on, and names one next step. Ordered by the people it affects. Texts are translation keys.
 */

/** Days in the current period; the same length before it is the comparison. */
export const SIGNAL_DAYS = 14;

/** One subject's count in the current or the previous period. */
export interface UsageRow {
  kind: UsageKind;
  subject: string;
  current: boolean;
  signedIn: boolean;
  sessions: number;
  /** Distinct accounts; 0 for signed-out use. */
  people: number;
}

export interface SignalData {
  /** null when migration 0015 is missing. */
  usage: UsageRow[] | null;
  /** First day with a count, or null. */
  usageSince: string | null;
  /** Accounts that opened a checkout in the last 30 days, and how many of them paid. */
  checkout: { opened: number; paid: number };
  /** Free accounts at a monthly limit this month, and how many of them opened a checkout. */
  atLimit: { people: number; ordered: number };
  /** Open feedback messages older than 3 days. */
  oldFeedback: number;
}

export type SignalArea = 'acquisition' | 'activation' | 'retention' | 'revenue' | 'quality';

export interface Signal {
  id: string;
  area: SignalArea;
  /** People or sessions affected; the order of the list. */
  affected: number;
  title: string;
  evidence: string;
  next: string;
  params: Record<string, string | number>;
  /** Parameters that are themselves translation keys. */
  names?: Record<string, string>;
  tab?: 'customers' | 'feedback' | 'revenue' | 'engagement';
}

export interface CtaRow {
  id: CtaId;
  label: string;
  seen: number;
  clicked: number;
  /** Percent of sessions that saw it, or null under MIN_SEEN. */
  rate: number | null;
  /** Points against the period before, when both have a sample. */
  change: number | null;
  signedOutSeen: number;
}

export interface PageRow {
  id: string;
  sessions: number;
  people: number;
  quickPct: number | null;
  errors: number;
}

export interface Improvement {
  signals: Signal[];
  ctas: CtaRow[];
  pages: PageRow[];
  usageSince: string | null;
  tracked: boolean;
}

const MIN_SEEN = 30;
const MIN_PEOPLE = 5;
/** Click rate under which a button that is seen often is listed. */
const LOW_RATE = 3;

const pct = (part: number, all: number) => (all > 0 ? Math.round((part / all) * 1000) / 10 : 0);

/** What to try for each activation step, by the step people do not reach. */
const STEP_ADVICE: Record<string, string> = {
  'Created a repertoire': tk('Offer one ready-made opening right after sign-in, so the first repertoire takes one tap.'),
  'Built 10+ moves': tk('Start new repertoires from a course or from their own games instead of an empty board.'),
  'Reviewed a card': tk('End every new line with a short first review, before people leave the page.'),
  'Came back on 2+ days': tk('Give a reason for tomorrow: show what is due next and offer the reminder email.'),
};

export function buildImprovement(data: Pick<AdminDashboardData, 'recentFunnel'>, customers: Pick<CustomerRawData, 'users' | 'visits'>, s: SignalData, now: number): Improvement {
  const signals: Signal[] = [];
  const add = (x: Signal) => signals.push(x);

  // Activation: the step that loses the most new people. Older accounts met an older app.
  const steps = data.recentFunnel.slice(1).map((step, i) => ({ ...step, from: data.recentFunnel[i].count, lost: Math.max(0, data.recentFunnel[i].count - step.count) }));
  const worst = steps.filter((x) => x.from >= MIN_PEOPLE).sort((a, b) => b.lost - a.lost)[0];
  if (worst && worst.lost / worst.from >= 0.3)
    add({
      id: 'funnel', area: 'activation', affected: worst.lost, tab: 'engagement',
      title: tk('Most people stop before this step: {step}'),
      evidence: tk('{lost} of {from} accounts opened 2 to 16 days ago did not get there ({pct}%).'),
      next: STEP_ADVICE[worst.label] ?? tk('Watch where people go instead of this step.'),
      params: { lost: worst.lost, from: worst.from, pct: pct(worst.lost, worst.from) },
      names: { step: worst.label },
    });

  // Retention, from visit days.
  if (customers.visits) {
    const days = new Map<string, string[]>();
    for (const v of customers.visits) days.set(v.userId, [...(days.get(v.userId) ?? []), v.day]);
    const joined = customers.users.filter((u) => u.createdAt >= now - 45 * DAY_MS && u.createdAt < now - 7 * DAY_MS);
    const gone = joined.filter((u) => {
      const first = dayKey(u.createdAt);
      const week = dayKey(u.createdAt + 7 * DAY_MS);
      return !(days.get(u.id) ?? []).some((d) => d > first && d <= week);
    }).length;
    if (joined.length >= MIN_PEOPLE && gone / joined.length >= 0.5)
      add({
        id: 'first-week', area: 'retention', affected: gone, tab: 'customers',
        title: tk('New people do not come back in their first week'),
        evidence: tk('{gone} of {all} accounts opened in the last 45 days had no second day within a week ({pct}%).'),
        next: tk('Leave something due the next day and ask for the reminder email at the end of the first session.'),
        params: { gone, all: joined.length, pct: pct(gone, joined.length) },
      });

    const recent = dayKey(now - 13 * DAY_MS);
    const before = dayKey(now - 41 * DAY_MS);
    const stopped = customers.users.filter((u) => {
      const list = days.get(u.id) ?? [];
      return list.filter((d) => d >= before && d < recent).length >= 6 && !list.some((d) => d >= recent);
    });
    if (stopped.length > 0)
      add({
        id: 'regulars', area: 'retention', affected: stopped.length, tab: 'customers',
        title: tk('Regular users have stopped coming'),
        evidence: tk('{n} people who came on 6 or more of the 28 days before have not opened the app for 14 days: {who}.'),
        next: tk('Write to them in person. They know the product, so one answer is worth more than a survey.'),
        params: { n: stopped.length, who: stopped.slice(0, 5).map((u) => u.name || u.email).join(', ') + (stopped.length > 5 ? '…' : '') },
      });
  }

  // Revenue.
  const unpaid = s.checkout.opened - s.checkout.paid;
  if (s.checkout.opened >= MIN_PEOPLE && unpaid / s.checkout.opened >= 0.4)
    add({
      id: 'checkout', area: 'revenue', affected: unpaid, tab: 'revenue',
      title: tk('People open the payment code and leave without paying'),
      evidence: tk('{n} of {all} people who opened a checkout in the last 30 days did not pay ({pct}%).'),
      next: tk('Buy a plan yourself on a phone, and compare how often the button that saves the QR code is clicked. If it is, the price or the benefits are what stops people.'),
      params: { n: unpaid, all: s.checkout.opened, pct: pct(unpaid, s.checkout.opened) },
    });
  const silent = s.atLimit.people - s.atLimit.ordered;
  if (s.atLimit.people >= MIN_PEOPLE && silent / s.atLimit.people >= 0.8)
    add({
      id: 'limit', area: 'revenue', affected: silent, tab: 'customers',
      title: tk('People reach a free limit and do not look at a plan'),
      evidence: tk('{n} of {all} free accounts at a monthly limit this month never opened a checkout.'),
      next: tk('Say in the limit dialog what they were about to get and the monthly price, not only that the limit is reached.'),
      params: { n: silent, all: s.atLimit.people },
    });
  if (s.oldFeedback > 0)
    add({
      id: 'feedback', area: 'quality', affected: s.oldFeedback, tab: 'feedback',
      title: tk('Feedback is waiting for an answer'),
      evidence: tk('{n} messages have been open for more than 3 days.'),
      next: tk('Answer or close them: these people already took the time to write.'),
      params: { n: s.oldFeedback },
    });

  // Counted use.
  const usage = s.usage ?? [];
  const sum = (kind: UsageKind, subject: string, current: boolean, signedIn?: boolean) =>
    usage.filter((r) => r.kind === kind && r.subject === subject && r.current === current && (signedIn === undefined || r.signedIn === signedIn)).reduce((n, r) => n + r.sessions, 0);
  const rateOf = (id: string, current: boolean) => {
    const seen = sum('seen', id, current);
    return seen >= MIN_SEEN ? pct(sum('click', id, current), seen) : null;
  };
  const ctas: CtaRow[] = (Object.keys(CTAS) as CtaId[])
    .map((id) => {
      const rate = rateOf(id, true);
      const old = rateOf(id, false);
      return { id, label: CTAS[id], seen: sum('seen', id, true), clicked: sum('click', id, true), rate, change: rate !== null && old !== null ? Math.round((rate - old) * 10) / 10 : null, signedOutSeen: sum('seen', id, true, false) };
    })
    .filter((c) => c.seen > 0)
    .sort((a, b) => b.seen - a.seen);

  for (const c of ctas) {
    if (c.rate === null) continue;
    const params = { seen: c.seen, clicked: c.clicked, rate: c.rate, drop: Math.abs(c.change ?? 0) };
    const area: SignalArea = c.id.startsWith('signin') || c.id === 'welcome-scan' ? 'acquisition' : c.id.startsWith('premium') || c.id === 'pricing-buy' ? 'revenue' : 'activation';
    if (c.change !== null && c.change <= -3)
      add({ id: `cta-drop-${c.id}`, area, affected: c.seen - c.clicked, title: tk('Fewer people click: {cta}'), evidence: tk('{rate}% of {seen} sessions, {drop} points less than in the 14 days before.'), next: tk('Look at what changed around this button in the last two weeks and undo it if nothing else explains the drop.'), params, names: { cta: c.label } });
    else if (c.rate < LOW_RATE)
      add({ id: `cta-${c.id}`, area, affected: c.seen - c.clicked, title: tk('Seen often, rarely clicked: {cta}'), evidence: tk('{clicked} clicks in {seen} sessions that saw it ({rate}%).'), next: tk('Say on the button what people get, or move it to the moment they need it. Change one thing, then compare after 14 days.'), params, names: { cta: c.label } });
  }

  const ids = [...new Set(usage.filter((r) => r.kind === 'page' && r.current).map((r) => r.subject))];
  const pages: PageRow[] = ids
    .map((id) => {
      const sessions = sum('page', id, true);
      return {
        id,
        sessions,
        people: usage.filter((r) => r.kind === 'page' && r.subject === id && r.current).reduce((n, r) => n + r.people, 0),
        quickPct: sessions >= MIN_SEEN ? pct(sum('quick', id, true), sessions) : null,
        errors: sum('error', id, true),
      };
    })
    .sort((a, b) => b.sessions - a.sessions);
  for (const p of pages) {
    const names = { page: pageLabel(p.id) };
    if (p.errors >= 3)
      add({ id: `error-${p.id}`, area: 'quality', affected: p.errors, title: tk('Errors on the page {page}'), evidence: tk('{n} of {all} sessions hit a script error.'), next: tk('Open the page with the browser console on a phone and on a computer, and fix this before adding anything to it.'), params: { n: p.errors, all: p.sessions }, names });
    // The dashboard is a way through to other pages, so a short stay there is normal.
    if (p.quickPct !== null && p.quickPct >= 40 && p.id !== 'dashboard')
      add({ id: `quick-${p.id}`, area: 'activation', affected: Math.round((p.sessions * p.quickPct) / 100), title: tk('People leave at once: {page}'), evidence: tk('{pct}% of {all} sessions left within 10 seconds.'), next: tk('Check what a first-time visitor sees there: it should show one clear thing to do, with an example, before asking for input.'), params: { pct: p.quickPct, all: p.sessions }, names });
  }

  return { signals: signals.sort((a, b) => b.affected - a.affected), ctas, pages, usageSince: s.usageSince, tracked: s.usage !== null };
}

const PAGE_LABELS: Record<string, string> = {
  welcome: tk('Welcome page'), dashboard: tk('Dashboard'), repertoire: tk('Repertoires'), scout: tk('Scout'), explorer: tk('Explorer'), library: tk('Library'),
  'blunder-review': tk('Mistake review'), puzzles: tk('Puzzles'), middlegame: tk('Middlegame'), endgames: tk('Endgames'), games: tk('Games'), statistics: tk('Statistics'),
  leaderboard: tk('Leaderboard'), achievements: tk('Achievements'), profile: tk('Profile'), settings: tk('Settings'), pricing: tk('Pricing'), about: tk('About'),
};
export const pageLabel = (id: string) => PAGE_LABELS[id] ?? id;
