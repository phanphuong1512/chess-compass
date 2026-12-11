import { englishT, plural, tk, type Translator } from '@/lib/i18n';
import type { ImportedGame } from '@/types/chess';
import type { LichessGamesOptions, LichessSpeed } from '@/lib/api/lichess';

/** Which games a Scout (or Mistake review) sample is built from. Pure, so it can be tested. */

export type TimeClass = 'bullet' | 'blitz' | 'rapid' | 'classical' | 'daily';
export type GameTypeFilter = 'all' | 'rated' | 'casual';
export type PeriodFilter = '1m' | '3m' | '6m' | '1y' | '2y' | 'all' | 'custom';

export interface ScoutFilters {
  timeClasses: TimeClass[];
  gameType: GameTypeFilter;
  period: PeriodFilter;
  /** Inclusive custom range, YYYY-MM-DD; used only when period is 'custom'. */
  from: string | null;
  to: string | null;
}

export const TIME_CLASSES: Array<{ id: TimeClass; label: string }> = [
  { id: 'bullet', label: tk('Bullet') },
  { id: 'blitz', label: tk('Blitz') },
  { id: 'rapid', label: tk('Rapid') },
  { id: 'classical', label: tk('Classical') },
  { id: 'daily', label: tk('Daily') },
];

export const GAME_TYPES: Array<{ id: GameTypeFilter; label: string }> = [
  { id: 'all', label: tk('All') },
  { id: 'rated', label: tk('Rated') },
  { id: 'casual', label: tk('Casual') },
];

export const PERIODS: Array<{ id: Exclude<PeriodFilter, 'custom'>; label: string; months: number | null; days: number | null }> = [
  { id: '1m', label: tk('1mo'), months: 1, days: 30 },
  { id: '3m', label: tk('3mo'), months: 3, days: 90 },
  { id: '6m', label: tk('6mo'), months: 6, days: 180 },
  { id: '1y', label: tk('1yr'), months: 12, days: 365 },
  { id: '2y', label: tk('2yr'), months: 24, days: 730 },
  { id: 'all', label: tk('All'), months: null, days: null },
];

/** Every time control, rated and casual, the last six months. */
export const DEFAULT_SCOUT_FILTERS: ScoutFilters = {
  timeClasses: TIME_CLASSES.map((t) => t.id),
  gameType: 'all',
  period: '6m',
  from: null,
  to: null,
};

/** Chess.com keeps at most this many monthly archives per fetch. */
export const MAX_ARCHIVE_MONTHS = 24;

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Reads filters from storage or user input, falling back to the defaults field by field. */
export function normalizeFilters(input: unknown): ScoutFilters {
  if (!input || typeof input !== 'object') return { ...DEFAULT_SCOUT_FILTERS };
  const o = input as Record<string, unknown>;
  const known = new Set<string>(TIME_CLASSES.map((t) => t.id));
  const classes = Array.isArray(o.timeClasses)
    ? TIME_CLASSES.map((t) => t.id).filter((id) => (o.timeClasses as unknown[]).includes(id) && known.has(id))
    : DEFAULT_SCOUT_FILTERS.timeClasses;
  const gameType = GAME_TYPES.some((g) => g.id === o.gameType) ? (o.gameType as GameTypeFilter) : DEFAULT_SCOUT_FILTERS.gameType;
  const period =
    o.period === 'custom' || PERIODS.some((p) => p.id === o.period) ? (o.period as PeriodFilter) : DEFAULT_SCOUT_FILTERS.period;
  const from = typeof o.from === 'string' && DAY.test(o.from) ? o.from : null;
  const to = typeof o.to === 'string' && DAY.test(o.to) ? o.to : null;
  return { timeClasses: classes, gameType, period, from, to };
}

/** A reason the filters cannot be applied, or null when they can. */
export function filtersProblem(f: ScoutFilters): string | null {
  if (f.timeClasses.length === 0) return tk('Pick at least one time control.');
  if (f.period === 'custom') {
    if (!f.from && !f.to) return tk('Pick a start or end date.');
    if (f.from && f.to && f.from > f.to) return tk('The start date is after the end date.');
  }
  return null;
}

export function sameFilters(a: ScoutFilters, b: ScoutFilters): boolean {
  return (
    a.gameType === b.gameType &&
    a.period === b.period &&
    (a.period !== 'custom' || (a.from === b.from && a.to === b.to)) &&
    a.timeClasses.length === b.timeClasses.length &&
    a.timeClasses.every((t) => b.timeClasses.includes(t))
  );
}

/** Speed of a game from its time-control string (Chess.com "180+2", "1/86400") or Lichess speed name. */
export function timeClassOf(timeControl: string | undefined): TimeClass {
  const s = (timeControl || '').trim().toLowerCase();
  if (s === 'bullet' || s === 'blitz' || s === 'rapid' || s === 'classical' || s === 'daily') return s;
  if (s === 'ultrabullet') return 'bullet';
  if (s === 'correspondence' || s.includes('/')) return 'daily';
  const [baseStr, incStr] = s.split('+');
  const base = Number(baseStr);
  if (!Number.isFinite(base) || base <= 0) return 'blitz';
  const total = base + 40 * (Number(incStr) || 0);
  if (total < 180) return 'bullet';
  if (total < 600) return 'blitz';
  if (total < 1800) return 'rapid';
  return 'classical';
}

const DAY_MS = 86_400_000;

/** The time window the filters select; null ends are open. */
export function filterWindow(f: ScoutFilters, now: number): { since: number | null; until: number | null } {
  if (f.period === 'custom') {
    return {
      since: f.from ? Date.parse(`${f.from}T00:00:00Z`) : null,
      until: f.to ? Date.parse(`${f.to}T23:59:59.999Z`) : null,
    };
  }
  const days = PERIODS.find((p) => p.id === f.period)?.days ?? null;
  return { since: days === null ? null : now - days * DAY_MS, until: null };
}

/** How many Chess.com monthly archives (newest first) cover the window. */
export function chessComMonthsFor(f: ScoutFilters, now: number): number {
  const { since } = filterWindow(f, now);
  if (since === null) return MAX_ARCHIVE_MONTHS;
  const a = new Date(now);
  const b = new Date(since);
  const span = (a.getUTCFullYear() - b.getUTCFullYear()) * 12 + (a.getUTCMonth() - b.getUTCMonth()) + 1;
  return Math.min(MAX_ARCHIVE_MONTHS, Math.max(1, span));
}

const SPEEDS: Record<TimeClass, LichessSpeed[]> = {
  bullet: ['ultraBullet', 'bullet'],
  blitz: ['blitz'],
  rapid: ['rapid'],
  classical: ['classical'],
  daily: ['correspondence'],
};

/** Lichess export options that ask the server for (roughly) the filtered games only. */
export function lichessOptionsFor(f: ScoutFilters, now: number): LichessGamesOptions {
  const { since, until } = filterWindow(f, now);
  const all = TIME_CLASSES.every((t) => f.timeClasses.includes(t.id));
  return {
    perfType: all ? undefined : f.timeClasses.flatMap((t) => SPEEDS[t]),
    rated: f.gameType === 'all' ? 'any' : f.gameType,
    since: since ?? undefined,
    until: until ?? undefined,
  };
}

function gameTime(g: ImportedGame): number | null {
  const t = Date.parse(DAY.test(g.date) ? `${g.date}T12:00:00Z` : g.date);
  return Number.isNaN(t) ? null : t;
}

/** Applies the filters to one downloaded game. Games of unknown rated status pass only 'All'. */
export function gameMatchesFilters(g: ImportedGame, f: ScoutFilters, now: number): boolean {
  if (!f.timeClasses.includes(timeClassOf(g.timeControl))) return false;
  if (f.gameType === 'rated' && g.rated !== true) return false;
  if (f.gameType === 'casual' && g.rated !== false) return false;
  const { since, until } = filterWindow(f, now);
  if (since === null && until === null) return true;
  const t = gameTime(g);
  if (t === null) return false;
  // Dates are whole days, so compare at day granularity.
  const day = Date.parse(`${new Date(t).toISOString().slice(0, 10)}T00:00:00Z`);
  if (since !== null && day < Date.parse(`${new Date(since).toISOString().slice(0, 10)}T00:00:00Z`)) return false;
  if (until !== null && day > until) return false;
  return true;
}

export function applyFilters(games: ImportedGame[], f: ScoutFilters, now: number): ImportedGame[] {
  return games.filter((g) => gameMatchesFilters(g, f, now));
}

const dayFmt = (iso: string, tag: string) => {
  const ms = Date.parse(`${iso}T12:00:00Z`);
  return Number.isNaN(ms)
    ? iso
    : new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(ms);
};

export interface FilterParts {
  timeControls: string;
  gameType: string;
  period: string;
  /** Every time control is on. */
  allTimeControls: boolean;
  /** Rated and casual games both count. */
  allGameTypes: boolean;
}

/** The three parts of a filter summary, translated. */
export function filterParts(f: ScoutFilters, t: Translator = englishT, tag = 'en-GB'): FilterParts {
  const allTimeControls = TIME_CLASSES.every((x) => f.timeClasses.includes(x.id));
  const timeControls = allTimeControls
    ? t('All time controls')
    : TIME_CLASSES.filter((x) => f.timeClasses.includes(x.id))
        .map((x) => t(x.label))
        .join(', ') || t('No time control');
  const gameType = f.gameType === 'all' ? t('Rated and casual') : f.gameType === 'rated' ? t('Rated') : t('Casual');
  let period: string;
  if (f.period === 'custom') {
    period =
      f.from && f.to
        ? t('{from} to {to}', { from: dayFmt(f.from, tag), to: dayFmt(f.to, tag) })
        : f.from
          ? t('Since {date}', { date: dayFmt(f.from, tag) })
          : f.to
            ? t('Until {date}', { date: dayFmt(f.to, tag) })
            : t('Any date');
  } else if (f.period === 'all') {
    period = t('All time');
  } else {
    const m = PERIODS.find((p) => p.id === f.period)?.months ?? 6;
    period = m % 12 === 0 ? plural(t, m / 12, 'Last {n} year', 'Last {n} years') : plural(t, m, 'Last {n} month', 'Last {n} months');
  }
  return { timeControls, gameType, period, allTimeControls, allGameTypes: f.gameType === 'all' };
}

/** One-line summary, e.g. "Blitz, Rapid · Rated · Last 6 months". */
export function describeFilters(f: ScoutFilters, t: Translator = englishT, tag = 'en-GB'): string {
  const p = filterParts(f, t, tag);
  return `${p.timeControls} · ${p.gameType} · ${p.period}`;
}

/**
 * A clock as players write it: "600" → "10+0", "180+2" → "3+2", "30+0" → "½+0".
 * Null when the platform gave only a class name ("rapid") or a daily game.
 */
export function clockLabel(timeControl: string | undefined): string | null {
  const s = (timeControl || '').trim();
  if (!/^\d+(\+\d+)?$/.test(s)) return null;
  const [baseStr, incStr = '0'] = s.split('+');
  const base = Number(baseStr);
  if (base <= 0) return null;
  const minutes = base % 60 === 0 ? String(base / 60) : base === 30 ? '½' : base === 15 ? '¼' : base === 45 ? '¾' : (base / 60).toFixed(1);
  return `${minutes}+${Number(incStr)}`;
}
