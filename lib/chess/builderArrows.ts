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

/**
 * Focused repertoire-first arrows used when Engine is off (and as the base layer when on):
 * - Your turn: shows your repertoire move(s) (100%, or on move 0 the ECO name of the position it reaches) — never unchosen global moves.
 * - Opponent's turn: shows up to 3 common opponent responses with their frequency %.
 */
export function computeRepertoireFocusArrows(params: {
  repertoireEdges: Array<{ uci: string; san: string }>;
  candidates: CandidateMoveRecommendation[];
  sideToMove: 'white' | 'black';
  repertoireColor: 'white' | 'black';
  /**
   * Names the position a repertoire move reaches (ECO name). Used only at the starting
   * position: the badge names what the move itself opens, never the repertoire's name
   * (a "Vienna" repertoire's 1.e4 is a King's Pawn Game, not the Vienna).
   */
  openingNameForMove?: (uci: string) => string | null | undefined;
  isStartingPosition?: boolean;
  maxOpponentArrows?: number;
}): BoardArrow[] {
  const {
    repertoireEdges,
    candidates,
    sideToMove,
    repertoireColor,
    openingNameForMove,
    isStartingPosition = false,
    maxOpponentArrows = 3,
  } = params;

  const byUci = new Map(candidates.map((c) => [c.uci, c]));
  const validEdges = repertoireEdges.filter((e) => e.uci.length >= 4);

  if (sideToMove === repertoireColor) {
    if (validEdges.length === 0) return [];

    if (validEdges.length === 1) {
      const edge = validEdges[0];
      const openingName = isStartingPosition ? (openingNameForMove?.(edge.uci)?.trim() ?? '') : '';
      const badge = openingName.length > 0 && openingName.length <= 20 ? openingName : '100%';
      return [
        {
          from: edge.uci.slice(0, 2),
          to: edge.uci.slice(2, 4),
          color: '#10B981',
          badge,
          badgeTone: 'repertoire',
          label: `${edge.san} · ${badge}`,
        },
      ];
    }

    const totalRate = validEdges.reduce(
      (sum, edge) => sum + (byUci.get(edge.uci)?.playRatePct ?? 0),
      0
    );
    const ranked = validEdges
      .map((edge, idx) => ({
        edge,
        idx,
        rate: byUci.get(edge.uci)?.playRatePct ?? 0,
      }))
      .sort((a, b) => (b.rate !== a.rate ? b.rate - a.rate : a.idx - b.idx))
      .slice(0, 3);

    return ranked.map(({ edge, rate }) => {
      const pct =
        totalRate > 0
          ? Math.round((rate / totalRate) * 100)
          : Math.round(100 / validEdges.length);
      const badge = `${pct}%`;
      return {
        from: edge.uci.slice(0, 2),
        to: edge.uci.slice(2, 4),
        color: '#10B981',
        badge,
        badgeTone: 'repertoire',
        label: `${edge.san} · ${badge}`,
      };
    });
  }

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
      const badge = `${pct}%`;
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
    const badge = `${pct}%`;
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
