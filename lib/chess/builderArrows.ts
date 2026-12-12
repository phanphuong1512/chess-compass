import type { CandidateMoveRecommendation } from './chessbookBuilder';

export interface BuilderArrowOptions {
  showRepertoire: boolean;
  showEngine: boolean;
  showMostPopular: boolean;
  showBestWinRate: boolean;
}

export const DEFAULT_BUILDER_ARROW_OPTIONS: BuilderArrowOptions = {
  showRepertoire: true,
  showEngine: true,
  showMostPopular: true,
  showBestWinRate: true,
};

export const BUILDER_ARROW_OPTIONS_KEY = 'cc_builder_arrow_options';

export type BoardArrowBadgeTone = 'popular' | 'win' | 'both' | 'repertoire' | 'engine';

export interface BoardArrow {
  from: string;
  to: string;
  color: string;
  badge?: string;
  badgeTone?: BoardArrowBadgeTone;
  label?: string;
}

export function sideWinPct(
  candidate: Pick<CandidateMoveRecommendation, 'whiteWinPct' | 'blackWinPct'>,
  side: 'white' | 'black'
): number {
  return Math.round(side === 'white' ? candidate.whiteWinPct : candidate.blackWinPct);
}

/**
 * Selects most popular and highest win-rate recommendation arrows for the repertoire builder,
 * merging them into one arrow when both point to the same move.
 */
export function computeBuilderArrows(params: {
  candidates: CandidateMoveRecommendation[];
  sideToMove: 'white' | 'black';
  options: Pick<BuilderArrowOptions, 'showMostPopular' | 'showBestWinRate'>;
}): BoardArrow[] {
  const { candidates, sideToMove, options } = params;
  if (!options.showMostPopular && !options.showBestWinRate) return [];

  const valid = candidates.filter((c) => c.uci.length >= 4 && c.totalGames > 0);
  if (valid.length === 0) return [];

  const totalSample = valid.reduce((sum, c) => sum + c.totalGames, 0);
  const minGamesForWinRate = Math.max(5, Math.round(totalSample * 0.04));

  const mostPopular = [...valid].sort((a, b) => {
    if (b.totalGames !== a.totalGames) return b.totalGames - a.totalGames;
    return b.playRatePct - a.playRatePct;
  })[0];

  const winPool = valid.filter((c) => c.totalGames >= minGamesForWinRate);
  const effectiveWinPool = winPool.length > 0 ? winPool : valid;

  const bestWinRate = [...effectiveWinPool].sort((a, b) => {
    const diff = sideWinPct(b, sideToMove) - sideWinPct(a, sideToMove);
    if (diff !== 0) return diff;
    return b.totalGames - a.totalGames;
  })[0];

  const arrows: BoardArrow[] = [];

  if (
    options.showMostPopular &&
    options.showBestWinRate &&
    mostPopular.uci === bestWinRate.uci
  ) {
    const winPct = sideWinPct(bestWinRate, sideToMove);
    arrows.push({
      from: bestWinRate.uci.slice(0, 2),
      to: bestWinRate.uci.slice(2, 4),
      color: '#A855F7',
      badge: `★ ${winPct}%`,
      badgeTone: 'both',
      label: `${bestWinRate.san} · ${winPct}% win`,
    });
    return arrows;
  }

  if (options.showMostPopular) {
    const winPct = sideWinPct(mostPopular, sideToMove);
    arrows.push({
      from: mostPopular.uci.slice(0, 2),
      to: mostPopular.uci.slice(2, 4),
      color: '#F59E0B',
      badge: `${winPct}%`,
      badgeTone: 'popular',
      label: `${mostPopular.san} · ${winPct}% win`,
    });
  }

  if (options.showBestWinRate) {
    const winPct = sideWinPct(bestWinRate, sideToMove);
    if (!arrows.some((a) => a.from === bestWinRate.uci.slice(0, 2) && a.to === bestWinRate.uci.slice(2, 4))) {
      arrows.push({
        from: bestWinRate.uci.slice(0, 2),
        to: bestWinRate.uci.slice(2, 4),
        color: '#A855F7',
        badge: `${winPct}%`,
        badgeTone: 'win',
        label: `${bestWinRate.san} · ${winPct}% win`,
      });
    }
  }

  return arrows;
}

/** Longest opening name shown on an arrow badge; longer names are cut with an ellipsis. */
export const ARROW_NAME_MAX = 28;

/** "Vienna Game: Max Lange Defense, Paulsen" → ["Vienna Game", "Max Lange Defense", "Paulsen"]. */
function nameParts(name: string): string[] {
  return name
    .split(/:\s*|,\s*/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/**
 * The part of an opening name that is new compared with the current position's name, so a
 * variation reads by its own name: inside "Vienna Game", 2...Nc6 leads to "Max Lange Defense";
 * from the start, 1.c4 leads to "English Opening". Null when the move opens nothing new.
 */
export function newOpeningLabel(name: string | null | undefined, current: string | null | undefined): string | null {
  const next = nameParts(name?.trim() ?? '');
  if (next.length === 0) return null;
  const cur = nameParts(current?.trim() ?? '');
  let i = 0;
  while (i < next.length && i < cur.length && next[i] === cur[i]) i++;
  if (i === next.length) return null; // same name, or a broader one than where we are
  const label = next.slice(i).join(', ');
  return label.length <= ARROW_NAME_MAX ? label : `${label.slice(0, ARROW_NAME_MAX - 1).trimEnd()}…`;
}

/**
 * Focused repertoire-first arrows used when Engine is off (and as the base layer when on):
 * - Your turn: each repertoire move is labelled with the opening it leads into (ECO name of the position
 *   it reaches) when that name differs from the current one, at any move: 1.c4 "English Opening",
 *   2.Nc3 "Vienna Game", followed by the move's share of your repertoire lines ("English Opening · 99%";
 *   100% for your only move). A move that opens nothing new shows the share alone. Never unchosen global moves.
 * - Opponent's turn: shows up to 3 common opponent responses with their frequency %, named the same way
 *   when the reply enters a named line (2...Nc6 "Max Lange Defense · 22%").
 */
export function computeRepertoireFocusArrows(params: {
  /** `lines`: how many repertoire lines continue through this move (for the share when no name applies). */
  repertoireEdges: Array<{ uci: string; san: string; lines?: number }>;
  candidates: CandidateMoveRecommendation[];
  sideToMove: 'white' | 'black';
  repertoireColor: 'white' | 'black';
  /** Names the position a repertoire move reaches (ECO name), never the repertoire's own name. */
  openingNameForMove?: (uci: string) => string | null | undefined;
  /** ECO name of the current position; a move whose name equals it opens nothing new. */
  currentOpeningName?: string | null;
  maxOpponentArrows?: number;
}): BoardArrow[] {
  const { repertoireEdges, candidates, sideToMove, repertoireColor, openingNameForMove, currentOpeningName, maxOpponentArrows = 3 } = params;

  const validEdges = repertoireEdges.filter((e) => e.uci.length >= 4);

  if (sideToMove === repertoireColor) {
    if (validEdges.length === 0) return [];
    const current = currentOpeningName?.trim() ?? '';
    const totalLines = validEdges.reduce((sum, e) => sum + Math.max(0, e.lines ?? 0), 0);
    return validEdges.map((edge) => {
      const name = newOpeningLabel(openingNameForMove?.(edge.uci), current);
      const pct =
        validEdges.length === 1
          ? 100
          : totalLines > 0
            ? Math.round((Math.max(0, edge.lines ?? 0) / totalLines) * 100)
            : Math.round(100 / validEdges.length);
      // Name and share together ("English Opening · 99%"); the share alone when the move opens nothing new.
      const badge = name ? `${name} · ${pct}%` : `${pct}%`;
      return {
        from: edge.uci.slice(0, 2),
        to: edge.uci.slice(2, 4),
        color: '#10B981',
        badge,
        badgeTone: 'repertoire' as const,
        label: `${edge.san} · ${badge}`,
      };
    });
  }

  const byUci = new Map(candidates.map((c) => [c.uci, c]));
  // Opponent's turn: highlight up to 3 common replies with their frequency %.
  const limit = Math.max(1, maxOpponentArrows);

  if (validEdges.length > 0) {
    const ranked = validEdges
      .map((edge, idx) => {
        const cand = byUci.get(edge.uci);
        return {
          edge,
          idx,
          playRatePct: cand?.playRatePct ?? 0,
          totalGames: cand?.totalGames ?? 0,
        };
      })
      .sort((a, b) => {
        if (b.playRatePct !== a.playRatePct) return b.playRatePct - a.playRatePct;
        if (b.totalGames !== a.totalGames) return b.totalGames - a.totalGames;
        return a.idx - b.idx;
      })
      .slice(0, limit);

    const hasStats = ranked.some((r) => r.playRatePct > 0);
    return ranked.map((item) => {
      const pct = hasStats
        ? Math.round(item.playRatePct)
        : Math.round(100 / ranked.length);
      const name = newOpeningLabel(openingNameForMove?.(item.edge.uci), currentOpeningName);
      const badge = name ? `${name} · ${pct}%` : `${pct}%`;
      return {
        from: item.edge.uci.slice(0, 2),
        to: item.edge.uci.slice(2, 4),
        color: '#F59E0B',
        badge,
        badgeTone: 'popular',
        label: `${item.edge.san} · ${badge}`,
      };
    });
  }

  const topCandidates = candidates
    .filter((c) => c.uci.length >= 4 && c.totalGames > 0)
    .sort((a, b) => {
      if (b.playRatePct !== a.playRatePct) return b.playRatePct - a.playRatePct;
      return b.totalGames - a.totalGames;
    })
    .slice(0, limit);

  return topCandidates.map((c) => {
    const pct = Math.round(c.playRatePct);
    const name = newOpeningLabel(openingNameForMove?.(c.uci), currentOpeningName);
    const badge = name ? `${name} · ${pct}%` : `${pct}%`;
    return {
      from: c.uci.slice(0, 2),
      to: c.uci.slice(2, 4),
      color: '#F59E0B',
      badge,
      badgeTone: 'popular',
      label: `${c.san} · ${badge}`,
    };
  });
}
