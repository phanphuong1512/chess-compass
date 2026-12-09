'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import { errorText, tk } from '@/lib/i18n';
import { useState, useEffect, useCallback } from 'react';
import {
  Globe,
  Key,
  Check,
  AlertCircle,
  Loader2,
  ChevronDown,
  BookOpen,
  Cpu,
  Trophy,
  ExternalLink,
  ShieldCheck,
  RefreshCw,
  X,
} from 'lucide-react';

const compactCount = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
import type { ExplorerResult, ExplorerMove, LichessCloudEval, LichessTablebase, LichessUser } from '@/types/chess';
import {
  queryExplorer,
  queryMastersExplorer,
  fetchCloudEval,
  fetchTablebase,
  verifyLichessToken,
  getSavedLichessToken,
  LichessAuthError,
} from '@/lib/api/lichess';
import { getMasterBookData, enrichExplorerResultWithEcoBook, loadOpeningBook } from '@/lib/chess/openings';

interface ExplorerPanelProps {
  fen: string;
  onSelectMove?: (san: string) => void;
}

/** Lichess tablebase categories, from the side to move. */
const TABLEBASE_VERDICT: Record<string, string> = {
  win: tk('win for the side to move'),
  'syzygy-win': tk('win for the side to move'),
  'maybe-win': tk('probably a win for the side to move'),
  'cursed-win': tk('win, but drawn by the 50-move rule'),
  draw: tk('draw'),
  'blessed-loss': tk('loss, but saved by the 50-move rule'),
  'maybe-loss': tk('probably a loss for the side to move'),
  'syzygy-loss': tk('loss for the side to move'),
  loss: tk('loss for the side to move'),
  unknown: tk('unknown'),
};

const RATING_GROUPS = [
  { label: '1400-1600', values: [1400, 1600] },
  { label: '1600-1800', values: [1600, 1800] },
  { label: '1800-2000', values: [1800, 2000] },
  { label: '2000-2200', values: [2000, 2200] },
  { label: '2200-2500', values: [2200, 2500] },
  { label: '2500+', values: [2500] },
];

export default function ExplorerPanel({ fen, onSelectMove }: ExplorerPanelProps) {
  const { t, tp, num } = useI18n();
  const [source, setSource] = useState<'masters' | 'community'>('masters');
  const [result, setResult] = useState<ExplorerResult | null>(null);
  const [cloudEval, setCloudEval] = useState<LichessCloudEval | null>(null);
  const [tablebase, setTablebase] = useState<LichessTablebase | null>(null);
  const [loading, setLoading] = useState(false);
  const [authRequired, setAuthRequired] = useState(false);
  const [usingOfflineBook, setUsingOfflineBook] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [selectedRatings, setSelectedRatings] = useState([1800, 2000, 2200, 2500]);
  const [showRatingFilter, setShowRatingFilter] = useState(false);

  // Token management
  const [showTokenDialog, setShowTokenDialog] = useState(false);
  const [tokenInput, setTokenInput] = useState('');
  const [connectedUser, setConnectedUser] = useState<LichessUser | null>(null);
  const [verifyingToken, setVerifyingToken] = useState(false);
  const [tokenSuccessMsg, setTokenSuccessMsg] = useState<string | null>(null);

  // Initialize saved token
  useEffect(() => {
    const saved = getSavedLichessToken();
    if (saved) {
      setTokenInput(saved);
      // Verify in background
      verifyLichessToken(saved).then((res) => {
        if (res.valid && res.user) {
          setConnectedUser(res.user);
        }
      });
    }
  }, []);

  // Fetch Cloud Eval and Tablebase independently (No Auth required for these two!)
  useEffect(() => {
    let cancelled = false;

    // 1. Cloud Stockfish
    fetchCloudEval(fen).then((evalData) => {
      if (!cancelled) setCloudEval(evalData);
    });

    // 2. 7-piece Tablebase
    fetchTablebase(fen).then((tbData) => {
      if (!cancelled) setTablebase(tbData);
    });

    return () => {
      cancelled = true;
    };
  }, [fen]);

  // Fetch Opening Explorer data (Masters or Community)
  const fetchExplorer = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);

    try {
      let data: ExplorerResult;
      if (source === 'masters') {
        data = await queryMastersExplorer(fen);
      } else {
        data = await queryExplorer(fen, { ratings: selectedRatings });
      }

      const enriched = enrichExplorerResultWithEcoBook(fen, data);
      setResult(enriched);
      setAuthRequired(false);
      setUsingOfflineBook(false);
    } catch (err) {
      const localFallback = (await loadOpeningBook(), getMasterBookData(fen));
      if (localFallback) {
        setResult(localFallback);
        setUsingOfflineBook(true);
        setAuthRequired(false);
      } else if (err instanceof LichessAuthError) {
        setAuthRequired(true);
        setUsingOfflineBook(false);
        setResult(null);
      } else {
        setErrorMessage(errorText(err, t, 'Could not reach the Lichess explorer.'));
        setUsingOfflineBook(false);
        setResult(null);
      }
    } finally {
      setLoading(false);
    }
  }, [fen, source, selectedRatings]);

  useEffect(() => {
    const timer = setTimeout(fetchExplorer, 250);
    return () => clearTimeout(timer);
  }, [fetchExplorer]);

  const handleSaveAndVerifyToken = async () => {
    const trimmed = tokenInput.trim();
    if (!trimmed) {
      localStorage.removeItem('hb_lichess_token');
      setConnectedUser(null);
      setAuthRequired(true);
      setShowTokenDialog(false);
      return;
    }

    setVerifyingToken(true);
    const check = await verifyLichessToken(trimmed);
    setVerifyingToken(false);

    if (check.valid && check.user) {
      localStorage.setItem('cc_lichess_token', trimmed);
      localStorage.removeItem('hb_lichess_token');
      setConnectedUser(check.user);
      setAuthRequired(false);
      setTokenSuccessMsg(t('Connected as @{name}', { name: check.user.username }));
      setTimeout(() => {
        setTokenSuccessMsg(null);
        setShowTokenDialog(false);
      }, 1500);
      fetchExplorer();
    } else {
      setErrorMessage(t(check.error || 'Lichess did not accept this token.'));
    }
  };

  const totalGames = result ? result.white + result.draws + result.black : 0;

  const getMoveStats = (move: ExplorerMove) => {
    const total = move.white + move.draws + move.black;
    if (total === 0) return { whiteP: 33, drawP: 34, blackP: 33, total: 0 };
    return {
      whiteP: (move.white / total) * 100,
      drawP: (move.draws / total) * 100,
      blackP: (move.black / total) * 100,
      total,
    };
  };

  return (
    <div className="flex flex-col gap-3 text-fg">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-fg/[0.08] pb-3">
        <div className="flex items-center gap-2 shrink-0">
          <Globe className="h-4 w-4 text-win" />
          <h3 className="text-xs font-bold text-fg">
            {t('Lichess Explorer')}
          </h3>
        </div>

        {/* Source Toggle: Masters vs Community */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="flex items-center rounded-lg bg-sunken border border-fg/10 p-0.5">
            <button
              type="button"
              onClick={() => setSource('masters')}
              className={`rounded-md px-2.5 py-1 text-2xs font-semibold transition-colors cursor-pointer ${
                source === 'masters'
                  ? 'bg-ink text-on-ink'
                  : 'text-fg-2 hover:text-fg'
              }`}
            >
              {t('Masters')}
            </button>
            <button
              type="button"
              onClick={() => setSource('community')}
              className={`rounded-md px-2.5 py-1 text-2xs font-semibold transition-colors cursor-pointer ${
                source === 'community'
                  ? 'bg-win text-fg'
                  : 'text-fg-2 hover:text-fg'
              }`}
            >
              {t('Lichess Games')}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowTokenDialog((v) => !v)}
            className={`flex items-center gap-1 rounded-lg px-2 py-1 text-2xs font-medium border transition-colors cursor-pointer ${
              connectedUser
                ? 'border-win/40 bg-win/15 text-win hover:bg-win/25'
                : 'border-fg/10 bg-fg/5 text-fg-2 hover:text-fg hover:bg-fg/10'
            }`}
            title={t('Manage Lichess Personal Access Token')}
          >
            <Key className="h-3 w-3" />
            <span>{connectedUser ? `@${connectedUser.username}` : t('Token')}</span>
          </button>
        </div>
      </div>

      {/* Cloud Stockfish 19 94MB NNUE Evaluation Banner (Always live, Zero Auth needed) */}
      {cloudEval && cloudEval.pvs && cloudEval.pvs.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-win/30 bg-win/10 px-3 py-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Cpu className="h-4 w-4 text-win shrink-0" />
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-bold text-fg">{t('Lichess cloud eval')}</span>
              <span className="text-fg-2 font-mono text-2xs">d{cloudEval.depth}</span>
              <span className="font-mono font-bold text-fg ml-0.5">
                {cloudEval.pvs[0].cp !== undefined
                  ? `${cloudEval.pvs[0].cp > 0 ? '+' : ''}${(cloudEval.pvs[0].cp / 100).toFixed(2)}`
                  : cloudEval.pvs[0].mate !== undefined
                    ? `M${cloudEval.pvs[0].mate}`
                    : '0.00'}
              </span>
            </div>
          </div>
          <span className="text-2xs font-mono text-win/80 truncate max-w-[140px] shrink-0">
            {cloudEval.pvs[0].moves.split(' ').slice(0, 4).join(' ')}...
          </span>
        </div>
      )}

      {/* Tablebase solution banner if endgame <= 7 pieces */}
      {tablebase && tablebase.category && (
        <div className="flex items-center justify-between rounded-xl border border-win/30 bg-win/10 px-3 py-2 text-xs">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-win shrink-0" />
            <span className="font-semibold text-win capitalize">
              {t('Tablebase: {verdict}', { verdict: t(TABLEBASE_VERDICT[tablebase.category] ?? tablebase.category) })}
              {tablebase.dtm ? ` · DTM ${Math.abs(tablebase.dtm)}` : ''}
            </span>
          </div>
          {tablebase.moves.length > 0 && (
            <span className="font-mono text-win font-bold">
              {t('Best: {move}', { move: tablebase.moves[0].san })}
            </span>
          )}
        </div>
      )}

      {/* Token Modal / Configuration Dialog */}
      {showTokenDialog && (
        <div className="rounded-xl border border-fg/10 bg-raised p-4 text-xs shadow-2xl animate-in fade-in">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-win" />
              <span className="font-bold text-fg">{t('Lichess Personal Access Token')}</span>
            </div>
            <button
              type="button"
              onClick={() => setShowTokenDialog(false)}
              aria-label={t('Close token settings')}
              className="text-fg-2 hover:text-fg cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <p className="text-xs text-fg mb-3 leading-relaxed">
            {t('Lichess asks for a personal access token to query the Opening Explorer. The token is free and needs no scopes.')}
          </p>

          <div className="flex flex-col gap-2 mb-3">
            <div className="flex items-center gap-2">
              <input
                type="password"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder={t('Paste your lip_… token')}
                className="flex-1 rounded-lg bg-scrim border border-fg/20 px-3 py-2 text-xs text-fg placeholder-fg-3 outline-none focus:border-win"
                onKeyDown={(e) => e.key === 'Enter' && handleSaveAndVerifyToken()}
              />
              <button
                type="button"
                onClick={handleSaveAndVerifyToken}
                disabled={verifyingToken}
                className="rounded-lg bg-win px-4 py-2 font-bold text-fg hover:bg-win transition-colors disabled:opacity-50 cursor-pointer flex items-center gap-1.5 shrink-0"
              >
                {verifyingToken ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Check className="h-3.5 w-3.5" />
                )}
                <span>{t('Save and verify')}</span>
              </button>
            </div>

            {tokenSuccessMsg && (
              <p className="text-2xs text-win font-semibold">{tokenSuccessMsg}</p>
            )}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-fg/10 text-2xs">
            <a
              href="https://lichess.org/account/oauth/token/create?description=Chess+Compass"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-win hover:underline font-medium"
            >
              <span>{t('Create a token on Lichess')}</span>
              <ExternalLink className="h-3 w-3" />
            </a>

            {connectedUser && (
              <button
                type="button"
                onClick={() => {
                  localStorage.removeItem('cc_lichess_token');
                  localStorage.removeItem('hb_lichess_token');
                  setTokenInput('');
                  setConnectedUser(null);
                  setAuthRequired(true);
                }}
                className="text-loss hover:underline cursor-pointer"
              >
                {t('Remove token')}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Non-blocking Built-in Master Book Notice (when Lichess Token is not set) */}
      {usingOfflineBook && !connectedUser && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-ink/25 bg-ink/10 px-3 py-2 text-2xs text-ink">
          <span>{t('Showing Masters games from a saved copy of the Lichess Masters database. Add a free Lichess token for live data at your rating.')}</span>
          <button
            type="button"
            onClick={() => setShowTokenDialog(true)}
            className="shrink-0 rounded-md bg-ink/20 border border-ink/40 px-2 py-0.5 text-2xs font-bold text-ink hover:bg-ink/30 cursor-pointer"
          >
            {t('Connect')}
          </button>
        </div>
      )}

      {/* Auth Required State (only shown for rare deep positions not in built-in Master Book) */}
      {authRequired && (
        <div className="rounded-xl border border-ink/30 bg-ink/10 p-4 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-ink mb-2" />
          <h4 className="text-sm font-bold text-fg mb-1">
            {t('Connect a Lichess token')}
          </h4>
          <p className="text-xs text-fg max-w-md mx-auto mb-3 leading-relaxed">
            {t('To see live statistics from the Lichess Opening Explorer, add a free personal access token.')}
          </p>
          <div className="flex items-center justify-center gap-2">
            <a
              href="https://lichess.org/account/oauth/token/create?description=Chess+Compass"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-ink px-3.5 py-1.5 text-xs font-bold text-on-ink hover:bg-ink transition-colors"
            >
              <span>{t('1. Create a token on Lichess')}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
            <button
              type="button"
              onClick={() => setShowTokenDialog(true)}
              className="rounded-lg bg-fg/10 px-3.5 py-1.5 text-xs font-semibold text-fg hover:bg-fg/20 transition-colors cursor-pointer"
            >
              {t('2. Paste it here')}
            </button>
          </div>
        </div>
      )}

      {/* Rating Filter (Community Mode) */}
      {source === 'community' && (
        <div className="flex items-center justify-between">
          <span className="text-2xs text-fg-2 font-semibold">
            {t('Rating filter')}
          </span>
          <button
            type="button"
            onClick={() => setShowRatingFilter(!showRatingFilter)}
            className="flex items-center gap-1 rounded bg-fg/5 px-2 py-0.5 text-2xs text-fg-2 hover:text-fg transition-colors cursor-pointer"
          >
            {t('Ratings')} <ChevronDown className="h-3 w-3" />
          </button>
        </div>
      )}

      {showRatingFilter && source === 'community' && (
        <div className="flex flex-wrap gap-1 rounded-lg border border-fg/10 bg-sunken p-2">
          {RATING_GROUPS.map((group) => {
            const isSelected = group.values.some((v) => selectedRatings.includes(v));
            return (
              <button
                key={group.label}
                type="button"
                onClick={() => {
                  if (isSelected) {
                    setSelectedRatings(selectedRatings.filter((r) => !group.values.includes(r)));
                  } else {
                    setSelectedRatings([...selectedRatings, ...group.values]);
                  }
                }}
                className={`rounded px-2 py-0.5 text-2xs font-medium transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-win text-fg font-bold'
                    : 'bg-fg/5 text-fg-2 hover:text-fg'
                }`}
              >
                {group.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Loading Spinner */}
      {loading && (
        <div className="flex flex-col items-center justify-center py-8 gap-2">
          <Loader2 className="h-6 w-6 animate-spin text-win" />
          <span className="text-xs text-fg-2">{t('Loading Lichess data…')}</span>
        </div>
      )}

      {/* Error message */}
      {errorMessage && !authRequired && (
        <div className="rounded-lg border border-loss/30 bg-loss/10 p-3 text-center">
          <p className="text-xs text-loss">{errorMessage}</p>
          <button
            type="button"
            onClick={fetchExplorer}
            className="mt-2 inline-flex items-center gap-1 text-2xs text-loss hover:underline cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" /> {t('Try again')}
          </button>
        </div>
      )}

      {/* Real Live Opening Explorer Data */}
      {!loading && result && (
        <>
          {/* Total stats banner */}
          {totalGames > 0 ? (
            <div className="rounded-xl border border-fg/10 bg-fg/[0.03] p-3">
              <div className="flex h-3.5 w-full overflow-hidden rounded-full border border-line-strong bg-sunken">
                <div
                  className="bg-side-w"
                  style={{ width: `${(result.white / totalGames) * 100}%` }}
                  title={t('White wins: {n}%', { n: ((result.white / totalGames) * 100).toFixed(1) })}
                />
                <div
                  className="bg-draw"
                  style={{ width: `${(result.draws / totalGames) * 100}%` }}
                  title={t('Draws: {n}%', { n: ((result.draws / totalGames) * 100).toFixed(1) })}
                />
                <div
                  className="bg-side-b"
                  style={{ width: `${(result.black / totalGames) * 100}%` }}
                  title={t('Black wins: {n}%', { n: ((result.black / totalGames) * 100).toFixed(1) })}
                />
              </div>

              <div className="mt-2 flex justify-between text-2xs text-fg font-mono">
                <span className="font-semibold text-fg">
                  {tp(totalGames, '{n} game', '{n} games', { n: num(totalGames) })}
                </span>
                <span>
                  {t('{w}% White / {d}% draw / {b}% Black', {
                    w: ((result.white / totalGames) * 100).toFixed(0),
                    d: ((result.draws / totalGames) * 100).toFixed(0),
                    b: ((result.black / totalGames) * 100).toFixed(0),
                  })}
                </span>
              </div>

              {result.opening && (
                <div className="mt-2 flex items-center gap-1.5 text-xs text-ink font-semibold border-t border-fg/5 pt-1.5">
                  <BookOpen className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    <span className="tabular-nums">{result.opening.eco}</span> {result.opening.name}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-fg/10 bg-fg/[0.02] p-3 text-center space-y-1.5">
              <p className="text-xs text-fg-3 italic">
                {t('No games in the database reach this position.')}
              </p>
              {result.opening && (
                <div className="flex items-center justify-center gap-1.5 text-xs text-ink font-semibold">
                  <BookOpen className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    <span className="tabular-nums">{result.opening.eco}</span> {result.opening.name}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Moves Table */}
          {result.moves.length > 0 && (
            <div className="text-xs">
              <div className="grid grid-cols-[minmax(88px,1.55fr)_58px_46px_1.1fr] gap-x-1.5 px-1.5 pb-1 text-2xs font-bold text-fg-2 border-b border-fg/10 mb-1">
                <span>{t('Move')}</span>
                <span>{t('Games')}</span>
                <span>{t('Avg rating')}</span>
                <span className="text-right pr-1">{t('White / draw / Black')}</span>
              </div>

              <div className="space-y-0.5 max-h-[300px] overflow-y-auto [scrollbar-width:thin]">
                {result.moves.map((move) => {
                  const stats = getMoveStats(move);
                  return (
                    <button
                      key={move.san}
                      type="button"
                      onClick={() => onSelectMove?.(move.san)}
                      className="grid w-full grid-cols-[minmax(88px,1.55fr)_58px_46px_1.1fr] items-center gap-x-1.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-fg/10 group cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-mono font-bold text-fg group-hover:text-win">
                            {move.san}
                          </span>
                          {move.isBookMove && (
                            <span
                              className="shrink-0 rounded bg-win/15 border border-win/30 px-1 py-0 text-2xs font-mono font-bold text-win"
                              title={
                                move.opening
                                  ? `${move.opening.eco} ${move.opening.name}`
                                  : t('Opening book move')
                              }
                            >
                              {t('BOOK')}
                            </span>
                          )}
                        </div>
                        {move.opening && (
                          <p className="text-2xs text-fg-2 truncate leading-tight">
                            {move.opening.eco} {move.opening.name}
                          </p>
                        )}
                      </div>
                      <span className="text-fg text-2xs tabular-nums" title={stats.total.toLocaleString()}>
                        {compactCount.format(stats.total)}
                      </span>
                      <span className="text-fg-2 text-2xs tabular-nums">
                        {move.averageRating || '—'}
                      </span>
                      <div className="flex h-2.5 w-full overflow-hidden rounded-full border border-fg/10 bg-sunken">
                        <div className="bg-side-w" style={{ width: `${stats.whiteP}%` }} />
                        <div className="bg-draw" style={{ width: `${stats.drawP}%` }} />
                        <div className="bg-side-b" style={{ width: `${stats.blackP}%` }} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Top Master Games Section */}
          {result.topGames && result.topGames.length > 0 && (
            <div className="mt-2 border-t border-fg/[0.08] pt-2">
              <h4 className="text-2xs font-bold text-fg-2 mb-1.5">
                {t('Top master games ({n})', { n: result.topGames.length })}
              </h4>
              <div className="space-y-1">
                {result.topGames.map((game) => (
                  <a
                    key={game.id}
                    href={`https://lichess.org/${game.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-lg bg-fg/[0.02] border border-fg/5 px-2.5 py-1.5 text-2xs hover:bg-fg/[0.06] transition-colors group"
                  >
                    <div className="truncate">
                      <span className="font-medium text-fg group-hover:text-win">
                        {game.white.name} ({game.white.rating}) – {game.black.name} ({game.black.rating})
                      </span>
                      <span className="ml-1 text-2xs text-fg-3">{game.year}</span>
                    </div>
                    <span className="ml-2 font-mono font-bold shrink-0 text-fg">
                      {game.winner === 'white' ? '1-0' : game.winner === 'black' ? '0-1' : '½-½'}
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
