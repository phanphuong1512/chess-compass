/**
 * Layout of the labels drawn on board arrows. Positions are in percent of the board (0–100).
 * Pure so the board component stays thin and the rules are testable.
 */

export interface BadgePoint {
  x: number;
  y: number;
}

/** Splits "Exchange Variation · 20%" into the name and the short value shown on the board. */
export function splitArrowBadge(badge: string): { name: string | null; short: string } {
  const i = badge.lastIndexOf(' · ');
  if (i < 0) return { name: null, short: badge };
  return { name: badge.slice(0, i), short: badge.slice(i + 3) };
}

/**
 * Pushes labels apart until no two centres are closer than `minDist` horizontally-weighted
 * distance, so short labels never sit on top of each other. Labels move symmetrically along the
 * line between them (straight down/up when they coincide) and stay inside the board.
 */
export function spreadBadges(points: BadgePoint[], minDist = 7, iterations = 12): BadgePoint[] {
  const out = points.map((p) => ({ ...p }));
  for (let it = 0; it < iterations; it++) {
    let moved = false;
    for (let i = 0; i < out.length; i++) {
      for (let j = i + 1; j < out.length; j++) {
        const dx = out[j].x - out[i].x;
        const dy = out[j].y - out[i].y;
        // Labels are wide and short: overlap is mostly a vertical problem.
        const d = Math.hypot(dx / 2, dy);
        if (d >= minDist) continue;
        const push = (minDist - d) / 2;
        const ux = d === 0 ? 0 : dx / 2 / d;
        const uy = d === 0 ? 1 : dy / d;
        out[i].x -= ux * push * 2;
        out[i].y -= uy * push;
        out[j].x += ux * push * 2;
        out[j].y += uy * push;
        moved = true;
      }
    }
    if (!moved) break;
  }
  return out.map((p) => ({ x: clamp(p.x, 3, 97), y: clamp(p.y, 3, 97) }));
}

/** Index of the label nearest to the pointer, if it is within `radius` (percent of the board). */
export function nearestBadge(points: BadgePoint[], pointer: BadgePoint, radius = 9): number | null {
  let best: number | null = null;
  let bestD = radius;
  points.forEach((p, i) => {
    const d = Math.hypot(p.x - pointer.x, p.y - pointer.y);
    if (d <= bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}
