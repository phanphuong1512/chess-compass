/**
 * Review heatmap: one cell per local calendar day for the last year, laid out in week columns
 * (Monday first), like a contribution graph. Counts come only from review timestamps given.
 */
export interface HeatmapCell {
  /** Local midnight of the day. */
  date: number;
  count: number;
  /** 0 = no reviews, 1..4 = darker. */
  level: 0 | 1 | 2 | 3 | 4;
  /** True for days after today (padding in the last column). */
  future: boolean;
}

export interface Heatmap {
  /** Columns of 7 cells, Monday to Sunday. */
  weeks: HeatmapCell[][];
  total: number;
  activeDays: number;
}

const localMidnight = (ms: number) => {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

const addDays = (ms: number, n: number) => {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime();
};

/** Fixed thresholds so a colour means the same amount of work for every user. */
export function heatLevel(count: number): HeatmapCell['level'] {
  if (count <= 0) return 0;
  if (count < 10) return 1;
  if (count < 30) return 2;
  if (count < 60) return 3;
  return 4;
}

export function reviewHeatmap(reviewedAt: number[], now: number, weeks = 53): Heatmap {
  const today = localMidnight(now);
  const weekday = (new Date(today).getDay() + 6) % 7; // Monday = 0
  const firstMonday = addDays(today, -weekday - (weeks - 1) * 7);

  const counts = new Map<number, number>();
  for (const t of reviewedAt) {
    if (!Number.isFinite(t) || t < firstMonday) continue;
    const day = localMidnight(t);
    if (day > today) continue;
    counts.set(day, (counts.get(day) ?? 0) + 1);
  }

  const cols: HeatmapCell[][] = [];
  let total = 0;
  let activeDays = 0;
  for (let w = 0; w < weeks; w++) {
    const col: HeatmapCell[] = [];
    for (let d = 0; d < 7; d++) {
      const date = addDays(firstMonday, w * 7 + d);
      const future = date > today;
      const count = future ? 0 : counts.get(date) ?? 0;
      total += count;
      if (count > 0) activeDays++;
      col.push({ date, count, level: heatLevel(count), future });
    }
    cols.push(col);
  }
  return { weeks: cols, total, activeDays };
}
