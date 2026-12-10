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
      color: '#10B981',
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
        color: '#10B981',
        badge: `${winPct}%`,
        badgeTone: 'win',
        label: `${bestWinRate.san} · ${winPct}% win`,
      });
    }
  }

  return arrows;
}
