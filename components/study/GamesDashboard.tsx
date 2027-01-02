'use client';

import { usePopover } from '@/components/study/usePopover';
import { useEscape } from '@/components/study/useEscape';
import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { walkGameInRepertoires } from '@/lib/chess/repertoireWalk';
import { userColorOf } from '@/lib/chess/personalStats';
import { motion, AnimatePresence } from 'framer-motion';
import {
  RefreshCw,
  Upload,
  Settings2,
  ExternalLink,
  ChevronDown,
  X,
  Trash2,
  Plus,
  Minus,
  Equal,
  Loader2,
  CheckCircle2,
  Eye,
  BarChart3,
  Search,
  Filter,
  History,
  User,
  ChevronsLeft,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
  BookOpen,
  ScanText,
} from 'lucide-react';
import { Chess } from 'chess.js';
import type { Repertoire, ImportedGame, DeviationReport, FSRSCard } from '@/types/chess';
import { fetchLichessGames } from '@/lib/api/lichess';
import { fetchChessComGames } from '@/lib/api/chesscom';
import { PlatformLogo } from '@/components/icons/PlatformIcons';
import { RepertoireDAG, fenToNodeId, STARTING_FEN } from '@/lib/chess/dag';
import { createCard } from '@/lib/fsrs/scheduler';
import { TIME_CLASSES, clockLabel, timeClassOf } from '@/lib/chess/scoutFilters';
import { TIME_CLASS_ICONS } from '@/components/study/ScoutFiltersInline';
import { accountKey, isValidUsername, platformLabel } from '@/lib/chess/playerAccounts';
import { checkAccountExists } from '@/lib/api/accountExists';
import {
  CONNECTED_ACCOUNTS_EVENT,
  readConnectedAccounts,
  writeConnectedAccounts,
  type ConnectedAccount,
} from '@/lib/chess/connectedAccounts';
import { gamesFromPgnText } from '@/lib/chess/pgnGames';
import { useAuth } from '@/lib/auth/useAuth';
import { limitsFor } from '@/lib/billing/plans';
import { notifyPremiumRequired } from '@/lib/billing/premiumEvents';

import { db } from '@/lib/db';
import { getGameReviewKey } from '@/lib/chess/gameReview';
import ChessBoard from './ChessBoard';
import GameReviewModal from './GameReviewModal';
import CursorTip from './CursorTip';
import TickBox from './TickBox';
import PgnSourcePanel from './PgnSourcePanel';
import type { PgnSource } from './AccountListInput';
import ScoresheetDialog from './scoresheet/ScoresheetDialog';
import { formatRatingDiff, ratingDiffOf, sideScore } from '@/lib/chess/gameResult';

/** "12. Nf3" or "12...Nf6" for the 1-based half-move `ply`; "?" when unknown. */
function moveLabel(ply: number | undefined, san: string | undefined): string {
  if (!ply || !san) return san ?? '?';
  const n = Math.ceil(ply / 2);
  return ply % 2 === 1 ? `${n}. ${san}` : `${n}...${san}`;
}

/** Columns of the games table: clock, players, result, repertoire, date, action. */
/** shortcut: the page walks every listed game through the repertoire, so it lists the newest 500; page the query if users need more. */
const MAX_LISTED = 500;
const GAME_ROW_GRID = 'grid grid-cols-[8.5rem_minmax(0,1.5fr)_7rem_minmax(0,1.7fr)_6rem_9rem] items-center gap-4';

interface GamesDashboardProps {
  repertoires: Repertoire[];
  allEdges: any[];
  allNodes: any[];
  onAddToTraining: (nodeId: string) => void;
}

interface AnalyzedGame extends ImportedGame {
  /** Null when none of the connected accounts played the game. */
  userColor: 'white' | 'black' | null;
  repertoireMatch?: {
    repertoireName: string;
    status: 'in-book' | 'off-book' | 'opp-off-book' | 'mistake' | 'deviated';
    deviationPly?: number;
    playedMove?: string;
    preparedMove?: string;
    isTrained?: boolean;
    /** Half-moves the game stayed in the repertoire. */
    bookPlies?: number;
  };
}

export default function GamesDashboard({
  repertoires,
  allEdges,
  allNodes,
  onAddToTraining,
}: GamesDashboardProps) {
  const { t, tp } = useI18n();
  const { user: authUser } = useAuth();
  // Connected Accounts
  const [accounts, setAccounts] = useState<ConnectedAccount[]>([]);
  // False until localStorage is read, so a returning user never sees the connect card flash.
  const [accountsLoaded, setAccountsLoaded] = useState(false);

  // Selected account filter: 'all' or account.id
  const [selectedAccountId, setSelectedAccountId] = useState<string>('all');
  const { open: showAccountsDropdown, setOpen: setShowAccountsDropdown, rootRef: accountsMenuRef } = usePopover();

  // New account form inside dropdown
  const [newPlatform, setNewPlatform] = useState<'lichess' | 'chesscom'>('chesscom');
  const [newUsername, setNewUsername] = useState('');
  const [isAddingAccount, setIsAddingAccount] = useState(false);
  const [accountError, setAccountError] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  // PGN Import Modal
  const [showPgnModal, setShowPgnModal] = useState(false);
  const [showSheet, setShowSheet] = useState(false);
  const [importPgnText, setImportPgnText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const pgnGameCount = useMemo(() => gamesFromPgnText(importPgnText).length, [importPgnText]);
  const [importFrom, setImportFrom] = useState<'pgn' | 'otb'>('pgn');
  const [otb, setOtb] = useState<PgnSource | null>(null);
  const [importSide, setImportSide] = useState<'white' | 'black' | 'by_name'>('white');

  // Active game preview modal
  const [activePreviewGame, setActivePreviewGame] = useState<AnalyzedGame | null>(null);
  const [previewPly, setPreviewPly] = useState(0);

  // Syncing & Games states
  const [isSyncing, setIsSyncing] = useState(false);
  const [games, setGames] = useState<ImportedGame[]>([]);
  const [reviewedGames, setReviewedGames] = useState<Record<string, { whiteAccuracy: number; blackAccuracy: number }>>({});

  // Load reviews from Dexie & localStorage to instantly identify reviewed games
  useEffect(() => {
    const loadReviewedGames = async () => {
      const map: Record<string, { whiteAccuracy: number; blackAccuracy: number }> = {};
      if (typeof window !== 'undefined') {
        try {
          const raw = localStorage.getItem('cc_reviewed_games');
          if (raw) Object.assign(map, JSON.parse(raw));
        } catch {}
      }
      try {
        const stored = await db.gameReviews.toArray();
        for (const item of stored) {
          map[item.id] = {
            whiteAccuracy: item.whiteAccuracy,
            blackAccuracy: item.blackAccuracy,
          };
        }
      } catch {}
      setReviewedGames(map);
    };
    loadReviewedGames();
  }, [activePreviewGame]);

  // Filters
  const [filterRepertoire, setFilterRepertoire] = useState<string>('all');
  const [filterColor, setFilterColor] = useState<string>('all');
  const [filterResult, setFilterResult] = useState<string>('all');
  const [filterPlatform, setFilterPlatform] = useState<string>('all');
  const [filterTimeControl, setFilterTimeControl] = useState<string>('all');
  const [filterPeriod, setFilterPeriod] = useState<string>('all');

  // Build DAG for fast lookup
  const dag = useMemo(() => new RepertoireDAG(allNodes, allEdges), [allNodes, allEdges]);

  // The saved list also changes elsewhere: Settings, and the server copy that arrives after sign-in.
  useEffect(() => {
    const read = () => setAccounts(readConnectedAccounts());
    read();
    setAccountsLoaded(true);
    window.addEventListener(CONNECTED_ACCOUNTS_EVENT, read);
    return () => window.removeEventListener(CONNECTED_ACCOUNTS_EVENT, read);
  }, []);

  const loadStoredGames = useCallback(async () => {
    const stored = await db.games.toArray();
    stored.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    setGames(stored.slice(0, MAX_LISTED));
  }, []);

  useEffect(() => {
    loadStoredGames().catch(() => {});
  }, [loadStoredGames]);

  // Download each account's recent games into the stored ones; an account that fails keeps its old games.
  const syncGames = async (accountsList = accounts) => {
    setIsSyncing(true);
    setSyncError(null);
    const synced = new Set<string>();
    const failed: string[] = [];
    for (const acc of accountsList) {
      try {
        const fetched =
          acc.platform === 'lichess'
            ? await fetchLichessGames(acc.username, 40)
            : await fetchChessComGames(acc.username, 2);
        await db.games.bulkPut(fetched);
        synced.add(accountKey(acc));
      } catch (err) {
        console.warn(`Error syncing games for ${acc.username}:`, err);
        failed.push(acc.username);
      }
    }
    if (synced.size > 0) {
      const now = Date.now();
      writeConnectedAccounts(
        readConnectedAccounts().map((a) => (synced.has(accountKey(a)) ? { ...a, lastSynced: now } : a))
      );
    }
    if (failed.length > 0) setSyncError(t('Failed to sync games for {name}.', { name: failed.join(', ') }));
    await loadStoredGames().catch(() => {});
    setIsSyncing(false);
  };

  // Analyze games against active repertoires
  const analyzedGames: AnalyzedGame[] = useMemo(() => {
    const dag = new RepertoireDAG(allNodes, allEdges);
    return games.map((game) => {
      // Exact username match only; a game none of the accounts played has no user side.
      const userColor = userColorOf(game, accounts);
      let repMatch: AnalyzedGame['repertoireMatch'] = { repertoireName: '', status: 'off-book' };
      if (userColor) {
        const repIds = repertoires.filter((r) => r.color === userColor).map((r) => r.id);
        let sans: string[] = [];
        try {
          const c = new Chess();
          c.loadPgn(game.pgn);
          sans = c.history();
        } catch {
          sans = [];
        }
        const walk = walkGameInRepertoires(sans, userColor, dag, repIds);
        const name = repertoires.find((r) => r.id === walk.repertoireId)?.name ?? '';
        if (walk.repertoireId) {
          if (walk.left === 'you') {
            repMatch = { repertoireName: name, status: 'mistake', deviationPly: walk.ply + 1, playedMove: walk.playedSan, preparedMove: walk.preparedSan, isTrained: false };
          } else if (walk.left === 'opp') {
            repMatch = { repertoireName: name, status: 'opp-off-book', deviationPly: walk.ply + 1, playedMove: walk.playedSan };
          } else {
            // The game followed the repertoire until it ran out of prepared moves.
            repMatch = { repertoireName: name, status: 'in-book', bookPlies: walk.inBookPlies };
          }
        }
      }
      return { ...game, userColor, repertoireMatch: repMatch };
      // Games of an account that is no longer connected are not listed; imported ones always are.
    }).filter((g) => g.userColor || g.id.startsWith('pgn-'));
  }, [games, accounts, repertoires, allEdges, allNodes]);

  // Filtered games list
  const filteredGames = useMemo(() => {
    const selectedAcc =
      selectedAccountId !== 'all' ? accounts.find((a) => a.id === selectedAccountId) : null;

    return analyzedGames.filter((g) => {
      if (selectedAcc) {
        // The same name can exist on both platforms; filter by both.
        if (g.platform !== selectedAcc.platform) return false;
        const u = selectedAcc.username.trim().toLowerCase();
        if (g.white.trim().toLowerCase() !== u && g.black.trim().toLowerCase() !== u) {
          return false;
        }
      }
      // Platform filter
      if (filterPlatform !== 'all' && g.platform !== filterPlatform) return false;
      // Color filter
      if (filterColor !== 'all' && g.userColor !== filterColor) return false;
      // Time control filter
      if (filterTimeControl !== 'all') {
        if (!g.timeControl || timeClassOf(g.timeControl) !== filterTimeControl) return false;
      }
      // Period filter
      if (filterPeriod !== 'all') {
        const days = parseInt(filterPeriod, 10);
        if (Number.isFinite(days) && days > 0) {
          const gameTs = new Date(g.date).getTime();
          if (Date.now() - gameTs > days * 86400000) return false;
        }
      }
      // Result filter
      if (filterResult !== 'all') {
        if (filterResult === 'win' && ((g.userColor === 'white' && g.result !== '1-0') || (g.userColor === 'black' && g.result !== '0-1'))) return false;
        if (filterResult === 'loss' && ((g.userColor === 'white' && g.result !== '0-1') || (g.userColor === 'black' && g.result !== '1-0'))) return false;
        if (filterResult === 'draw' && g.result !== '1/2-1/2') return false;
      }
      // Repertoire filter
      if (filterRepertoire !== 'all') {
        if (!g.repertoireMatch?.repertoireName.toLowerCase().includes(filterRepertoire.toLowerCase())) return false;
      }
      return true;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [
    analyzedGames,
    accounts,
    selectedAccountId,
    filterPlatform,
    filterColor,
    filterTimeControl,
    filterPeriod,
    filterResult,
    filterRepertoire,
  ]);

  // Format relative time (e.g. "20h ago", "5d ago")
  const formatTimeAgo = (timestamp: number) => {
    const diffHours = Math.round((Date.now() - timestamp) / (1000 * 3600));
    if (diffHours < 1) return t('just now');
    if (diffHours < 24) return t('{n}h ago', { n: diffHours });
    const diffDays = Math.round(diffHours / 24);
    return t('{n}d ago', { n: diffDays });
  };

  // Add Account handler
  const handleAddAccount = async () => {
    const username = newUsername.trim();
    if (!username || isAddingAccount) return;
    if (!isValidUsername(username)) {
      setAccountError(t('Usernames use letters, digits, _ and -.'));
      return;
    }
    if (accounts.some((a) => accountKey(a) === accountKey({ platform: newPlatform, username }))) {
      setAccountError(t('This account is already linked.'));
      return;
    }
    const accountLimit = limitsFor(authUser?.limited !== true).linkedAccounts;
    if (accounts.length >= accountLimit) {
      notifyPremiumRequired({ limit: 'linked_accounts', max: accountLimit, used: accounts.length });
      return;
    }
    setAccountError(null);
    setIsAddingAccount(true);
    const found = await checkAccountExists(newPlatform, username);
    setIsAddingAccount(false);
    if (found === 'missing') {
      setAccountError(t('No {platform} account named {name}.', { platform: platformLabel(newPlatform), name: username }));
      return;
    }
    const updated = [
      ...readConnectedAccounts(),
      { id: `${newPlatform}_${username.toLowerCase()}`, platform: newPlatform, username, lastSynced: 0 },
    ];
    writeConnectedAccounts(updated);
    setNewUsername('');
    setShowAccountsDropdown(false);
    syncGames(updated);
  };

  // Delete Account handler
  const handleDeleteAccount = (id: string) => {
    writeConnectedAccounts(accounts.filter((a) => a.id !== id));
    if (selectedAccountId === id) setSelectedAccountId('all');
  };

  // Handle PGN Import from modal
  const handleImportPgn = async () => {
    const plays = (name: string) => name.trim().toLowerCase() === otb?.player.trim().toLowerCase();
    const imported: ImportedGame[] =
      importFrom === 'pgn'
        ? gamesFromPgnText(importPgnText)
        : (otb?.games ?? []).flatMap((g) => (plays(g.white) ? { ...g, userSide: 'white' as const } : plays(g.black) ? { ...g, userSide: 'black' as const } : []));
    if (imported.length === 0) {
      setImportError(t('No finished game was found. Each game needs a White name, a Black name and a result.'));
      return;
    }
    try {
      await db.games.bulkPut(
        importFrom === 'otb' || importSide === 'by_name' ? imported : imported.map((g) => ({ ...g, userSide: importSide }))
      );
      await loadStoredGames();
      setImportError(null);
      setImportPgnText('');
      setOtb(null);
      setShowPgnModal(false);
    } catch {
      setImportError(t('Could not save the games in this browser.'));
    }
  };

  const closePgnModal = useCallback(() => setShowPgnModal(false), []);
  useEscape(showPgnModal, closePgnModal);

  // Preview game moves calculation
  const previewPositions = useMemo(() => {
    if (!activePreviewGame) return [];
    try {
      const c = new Chess();
      c.loadPgn(activePreviewGame.pgn);
      const moves = c.history();
      const posChess = new Chess();
      const fens: string[] = [STARTING_FEN];
      for (const m of moves) {
        posChess.move(m);
        fens.push(posChess.fen());
      }
      return fens;
    } catch {
      return [STARTING_FEN];
    }
  }, [activePreviewGame]);

  const currentPreviewFen = previewPositions[previewPly] || STARTING_FEN;

  // No account and nothing imported yet: the table would only say "no games", so ask for an account instead.
  const needsAccount = accountsLoaded && accounts.length === 0 && analyzedGames.length === 0;
  const lastSyncTime = Math.max(0, ...accounts.map((a) => a.lastSynced));

  return (
    <div className="w-full max-w-[1400px] mx-auto select-none space-y-6">
      {/* ========================================================================= */}
      {/* HEADER: YOUR GAMES + SYNC / IMPORT PGN / ACCOUNTS (SCREENSHOT 3) */}
      {/* ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">

          <div>
            <h1 className="font-narrow text-3xl font-bold tracking-tight text-fg max-md:sr-only">{t('Your games')}</h1>
            <p className="text-sm text-fg-2 md:mt-1">
              {analyzedGames.length === 0
                ? t('No games synced yet')
                : lastSyncTime > 0
                  ? tp(analyzedGames.length, '{n} game, synced {time}', '{n} games, synced {time}', { time: formatTimeAgo(lastSyncTime) })
                  : tp(analyzedGames.length, '{n} game', '{n} games')}
            </p>
            {syncError && <p role="alert" className="mt-1 text-xs text-loss">{syncError}</p>}
          </div>
        </div>

        {/* Top Right Action Buttons */}
        <div className={`relative flex flex-wrap items-center gap-2 self-start sm:self-auto ${needsAccount ? 'hidden' : ''}`}>
          {/* 1. Sync Button */}
          <button
            type="button"
            onClick={() => syncGames()}
            disabled={isSyncing}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-fg/10 bg-fg/5 hover:bg-fg/10 px-3.5 py-2 text-xs font-semibold text-fg transition-colors active:scale-[0.98] cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-fg ${isSyncing ? 'animate-spin text-ink' : ''}`} />
            <span>{t('Sync')}</span>
          </button>

          {/* 2. Import PGN Button */}
          <button
            type="button"
            onClick={() => setShowPgnModal(true)}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-fg/10 bg-fg/5 hover:bg-fg/10 px-3.5 py-2 text-xs font-semibold text-fg transition-colors active:scale-[0.98] cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 text-fg" />
            <span>{t('Import PGN')}</span>
          </button>

          <button data-cta="scan-sheet"
            type="button"
            onClick={() => setShowSheet(true)}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-fg/10 bg-fg/5 hover:bg-fg/10 px-3.5 py-2 text-xs font-semibold text-fg transition-colors active:scale-[0.98] cursor-pointer"
          >
            <ScanText className="h-3.5 w-3.5 text-fg" aria-hidden="true" />
            <span>{t('Scan a scoresheet')}</span>
          </button>

          {/* 3. Accounts Button & Dropdown (Screenshot 5); on phones the menu hangs from the whole button row */}
          <div ref={accountsMenuRef} className="sm:relative">
            <button
              type="button"
              onClick={() => setShowAccountsDropdown(!showAccountsDropdown)}
              className="flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-fg/10 bg-fg/5 hover:bg-fg/10 px-3.5 py-2 text-xs font-semibold text-fg transition-colors active:scale-[0.98] cursor-pointer"
            >
              <Settings2 className="h-3.5 w-3.5 text-fg" />
              <span>{t('Accounts')}</span>
              {(() => {
                const picked = accounts.find((a) => a.id === selectedAccountId);
                return (
                  <span className="inline-flex max-w-28 items-center gap-1 rounded-md bg-ink/20 px-1 py-0.2 text-2xs font-bold text-ink">
                    {picked && <PlatformLogo platform={picked.platform} size={10} />}
                    <span className="truncate" translate={picked ? 'no' : undefined}>{picked ? picked.username : t('All')}</span>
                  </span>
                );
              })()}
            </button>

            {/* ACCOUNTS DROPDOWN (SCREENSHOT 5) */}
            <AnimatePresence>
              {showAccountsDropdown && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 8 }}
                  className="absolute left-0 top-full z-50 mt-2 w-96 max-w-[calc(100vw-3rem)] sm:left-auto sm:right-0 rounded-2xl border border-fg/10 bg-surface p-4 shadow-2xl text-fg"
                >
                  <span className="block text-2xs font-bold text-fg-2 mb-2.5">
                    {t('Show games from')}
                  </span>

                  {/* All Accounts Option */}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAccountId('all');
                      setShowAccountsDropdown(false);
                    }}
                    aria-pressed={selectedAccountId === 'all'}
                    className={`mb-2 flex w-full items-center gap-2.5 rounded-xl p-2 px-3 text-left transition-colors cursor-pointer ${
                      selectedAccountId === 'all' ? 'bg-fg/5' : 'hover:bg-fg/5'
                    }`}
                  >
                    <TickBox state={selectedAccountId === 'all' ? 'on' : 'off'} />
                    <span className="text-xs font-semibold text-fg">{t('All accounts')}</span>
                  </button>

                  {/* Connected Accounts List */}
                  <div className="space-y-1 mb-3">
                    {accounts.map((acc) => (
                      <div
                        key={acc.id}
                        className={`flex items-center justify-between gap-2 rounded-xl p-2 px-3 transition-colors group ${
                          selectedAccountId === acc.id ? 'bg-fg/5' : 'hover:bg-fg/5'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAccountId(acc.id);
                            setShowAccountsDropdown(false);
                          }}
                          aria-pressed={selectedAccountId === acc.id}
                          title={t('Show only this account')}
                          className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                        >
                          <TickBox state={selectedAccountId === acc.id ? 'on' : 'off'} />
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-line bg-sunken text-fg">
                            <PlatformLogo platform={acc.platform} size={14} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-fg leading-tight truncate">
                              {acc.username}{' '}
                              <span className="font-normal text-fg-2 text-2xs">
                                {acc.platform === 'lichess' ? 'Lichess' : 'Chess.com'}
                              </span>
                            </p>
                            <p className="text-2xs text-fg-3 truncate">
                              {acc.lastSynced > 0 ? t('synced {time}', { time: formatTimeAgo(acc.lastSynced) }) : t('not synced yet')}
                            </p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteAccount(acc.id)}
                          className="text-fg-3 hover:text-loss transition-colors p-1 shrink-0"
                          title={t('Delete account')}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Add New Account Form */}
                  <div className="border-t border-fg/[0.08] pt-3">
                    <div className="flex gap-1.5 items-center min-w-0">
                      <div className="flex shrink-0 rounded-xl bg-canvas p-0.5" role="group" aria-label={t('Platform')}>
                        {(['chesscom', 'lichess'] as const).map((pl) => (
                          <button
                            key={pl}
                            type="button"
                            onClick={() => setNewPlatform(pl)}
                            aria-pressed={newPlatform === pl}
                            title={pl === 'chesscom' ? 'Chess.com' : 'Lichess'}
                            className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                              newPlatform === pl ? 'bg-surface text-fg ring-1 ring-line' : 'text-fg-3 opacity-60 hover:opacity-100'
                            }`}
                          >
                            <PlatformLogo platform={pl} size={14} />
                          </button>
                        ))}
                      </div>

                      <input
                        type="text"
                        value={newUsername}
                        onChange={(e) => {
                  setNewUsername(e.target.value);
                  setAccountError(null);
                }}
                        placeholder={newPlatform === 'lichess' ? t('Lichess username') : t('Chess.com username')}
                        onKeyDown={(e) => e.key === 'Enter' && handleAddAccount()}
                        className="flex-1 min-w-0 w-full rounded-xl border border-fg/10 bg-canvas px-2.5 py-1.5 text-xs text-fg placeholder-fg-3 outline-none focus:border-ink/70"
                      />

                      <button
                        type="button"
                        onClick={handleAddAccount}
                        disabled={!newUsername.trim() || isAddingAccount}
                        className="shrink-0 flex h-7 w-7 items-center justify-center rounded-xl bg-ink text-on-ink hover:bg-ink disabled:opacity-50 transition-colors cursor-pointer"
                        title={t('Add account')}
                      >
                        {isAddingAccount ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                      </button>
                    </div>
                    {accountError && <p role="alert" className="mt-2 text-xs text-loss">{accountError}</p>}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* FILTER BAR (SCREENSHOT 3) */}
      {/* ========================================================================= */}
      {needsAccount && (
        <section aria-labelledby="games-connect-h" className="mx-auto max-w-xl rounded-xl border border-line bg-surface p-6 sm:p-8">
          <h3 id="games-connect-h" className="font-narrow text-xl font-bold text-fg">{t('Connect your chess account')}</h3>
          <p className="mt-1.5 text-sm text-fg-2">
            {t('Enter your Chess.com or Lichess username. Your recent games are pulled in and checked against your repertoire.')}
          </p>
          <form
            className="mt-5 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              handleAddAccount();
            }}
          >
            <div role="group" aria-label={t('Platform')} className="grid grid-cols-2 gap-1 rounded-lg bg-sunken p-1">
              {(['chesscom', 'lichess'] as const).map((pl) => {
                const active = newPlatform === pl;
                return (
                  <button
                    key={pl}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setNewPlatform(pl)}
                    className={`flex h-9 items-center justify-center gap-2 rounded-md text-sm font-semibold transition-colors duration-150 ${
                      active ? 'bg-raised text-fg ring-1 ring-line-strong' : 'text-fg-2 hover:text-fg'
                    }`}
                  >
                    <PlatformLogo platform={pl} size={16} />
                    {pl === 'lichess' ? 'Lichess' : 'Chess.com'}
                  </button>
                );
              })}
            </div>
            <label className="block">
              <span className="sr-only">{t('Username')}</span>
              <input
                type="text"
                value={newUsername}
                onChange={(e) => {
                  setNewUsername(e.target.value);
                  setAccountError(null);
                }}
                placeholder={newPlatform === 'lichess' ? t('Lichess username') : t('Chess.com username')}
                autoComplete="off"
                spellCheck={false}
                className="h-11 w-full rounded-lg border border-line-strong bg-canvas px-3.5 text-sm text-fg placeholder:text-fg-3 focus:border-ink focus:outline-none"
              />
            </label>
            {accountError && <p role="alert" className="text-xs text-loss">{accountError}</p>}
            <button
              type="submit"
              disabled={!newUsername.trim() || isAddingAccount}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-ink text-sm font-semibold text-on-ink transition-colors duration-150 hover:bg-ink-strong disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${isAddingAccount ? 'animate-spin' : ''}`} aria-hidden="true" />
              {t('Connect and sync games')}
            </button>
          </form>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-xs text-fg-2">
            <span>{t('Only your public games are scanned. We never ask for a password.')}</span>
            <button
              type="button"
              onClick={() => setShowPgnModal(true)}
              className="inline-flex items-center gap-1.5 font-semibold text-ink hover:text-ink-strong"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              {t('Import PGN instead')}
            </button>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <span className="text-sm text-fg">{t('Played over the board?')}</span>
            <button data-cta="scan-sheet" type="button" onClick={() => setShowSheet(true)} className="btn-tactile inline-flex items-center gap-2 px-4 text-sm">
              <ScanText className="h-4 w-4" aria-hidden="true" />
              {t('Scan a scoresheet')}
            </button>
          </div>
        </section>
      )}

      <div className={`flex flex-nowrap overflow-x-auto pb-1 md:flex-wrap md:overflow-visible md:pb-0 items-center gap-2 [scrollbar-width:none] ${needsAccount ? 'hidden' : ''}`}>
        {/* Filter: Repertoire */}
        <FilterSelect label={t('Filter by repertoire')} value={filterRepertoire} onChange={setFilterRepertoire}>
          <option value="all">{t('Repertoire')}</option>
          {repertoires.map((r) => (
            <option key={r.id} value={r.name}>{r.name}</option>
          ))}
        </FilterSelect>

        {/* Filter: Color */}
        <FilterSelect label={t('Filter by colour')} value={filterColor} onChange={setFilterColor}>
          <option value="all">{t('Color')}</option>
          <option value="white">{t('White')}</option>
          <option value="black">{t('Black')}</option>
        </FilterSelect>

        {/* Filter: Result */}
        <FilterSelect label={t('Filter by result')} value={filterResult} onChange={setFilterResult}>
          <option value="all">{t('Result')}</option>
          <option value="win">{t('Wins')}</option>
          <option value="loss">{t('Losses')}</option>
          <option value="draw">{t('Draws')}</option>
        </FilterSelect>

        {/* Filter: Platform */}
        <FilterSelect label={t('Filter by platform')} value={filterPlatform} onChange={setFilterPlatform}>
          <option value="all">{t('Platform')}</option>
          <option value="chesscom">Chess.com</option>
          <option value="lichess">Lichess</option>
        </FilterSelect>

        {/* Filter: Time Control */}
        <FilterSelect label={t('Filter by time control')} value={filterTimeControl} onChange={setFilterTimeControl}>
          <option value="all">{t('Time control')}</option>
          {TIME_CLASSES.map((tc) => (
            <option key={tc.id} value={tc.id}>
              {t(tc.label)}
            </option>
          ))}
        </FilterSelect>

        {/* Filter: Period */}
        <FilterSelect label={t('Filter by period')} value={filterPeriod} onChange={setFilterPeriod}>
          <option value="all">{t('Period')}</option>
          <option value="7d">{t('Last 7 days')}</option>
          <option value="30d">{t('Last 30 days')}</option>
        </FilterSelect>
      </div>

      {/* ========================================================================= */}
      {/* GAMES TABLE LIST (SCREENSHOT 3) */}
      {/* ========================================================================= */}
      <div className={`hidden md:block overflow-x-auto rounded-2xl border border-fg/[0.08] bg-surface ${needsAccount ? '!hidden' : ''}`}>
        <div className="min-w-[56rem]">
        {/* Table Header */}
        <div className={`${GAME_ROW_GRID} border-b border-fg/[0.06] px-5 py-3 text-2xs font-bold text-fg-3`}>
          <span>{t('Time control')}</span>
          <span>{t('Players')}</span>
          <span>{t('Result')}</span>
          <span>{t('Repertoire')}</span>
          <span className="text-right">{t('Date')}</span>
          <span className="sr-only">{t('Action')}</span>
        </div>

        {/* Table Rows */}
        <div className="divide-y divide-fg/[0.04]">
          {filteredGames.length === 0 ? (
            <div className="py-12 text-center text-sm text-fg-2">
              {isSyncing ? (
                <div className="flex flex-col items-center gap-2">
                  <Loader2 className="h-6 w-6 animate-spin text-ink" />
                  <span>{t('Syncing games from Lichess & Chess.com...')}</span>
                </div>
              ) : (
                t('No games found matching the selected filters.')
              )}
            </div>
          ) : (
            filteredGames.slice(0, 40).map((game) => {
              const gameKey = getGameReviewKey(game);
              const reviewMeta = reviewedGames[gameKey];
              const isReviewed = Boolean(reviewMeta);
              const isWin =
                (game.userColor === 'white' && game.result === '1-0') ||
                (game.userColor === 'black' && game.result === '0-1');
              const isDraw = game.result === '1/2-1/2';

              return (
                <div
                  key={game.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setActivePreviewGame(game);
                    setPreviewPly(0);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActivePreviewGame(game);
                      setPreviewPly(0);
                    }
                  }}
                  className={`${GAME_ROW_GRID} cursor-pointer rounded-xl border border-transparent px-5 py-3 transition-colors hover:border-warn/60 hover:bg-raised`}
                >
                  {/* Time control & platform */}
                  <div className="flex min-w-0 items-center gap-2">
                    {(() => {
                      const tc = timeClassOf(game.timeControl);
                      const Icon = TIME_CLASS_ICONS[tc];
                      const tcName = game.timeControl ? t(TIME_CLASSES.find((c) => c.id === tc)?.label ?? '') : 'PGN';
                      return (
                        <>
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-line bg-sunken" title={platformLabel(game.platform)}>
                            <PlatformLogo platform={game.platform} size={14} />
                          </span>
                          <span className="min-w-0 leading-tight">
                            <span className="flex items-center gap-1 text-xs font-semibold text-fg">
                              {game.timeControl && <Icon className="h-3 w-3 shrink-0 text-fg-2" aria-hidden="true" />}
                              <span className="truncate">{tcName}</span>
                            </span>
                            {clockLabel(game.timeControl) && (
                              <span className="block text-2xs tabular-nums text-fg-3">{clockLabel(game.timeControl)}</span>
                            )}
                          </span>
                        </>
                      );
                    })()}
                  </div>

                  {/* Players: white on top, black below; the user's own name stands out */}
                  <div className="min-w-0 space-y-1">
                    {(['white', 'black'] as const).map((side) => {
                      const name = side === 'white' ? game.white : game.black;
                      const rating = side === 'white' ? game.whiteRating : game.blackRating;
                      const mine = game.userColor === side;
                      return (
                        <div key={side} className="flex min-w-0 items-center gap-2 text-xs">
                          <span
                            className={`h-2.5 w-2.5 shrink-0 rounded-full border ${
                              side === 'white' ? 'border-side-b/40 bg-side-w' : 'border-side-w/50 bg-side-b'
                            }`}
                            title={side === 'white' ? t('White') : t('Black')}
                          />
                          <span className={`truncate ${mine ? 'font-semibold text-fg' : 'text-fg-2'}`} translate="no">
                            {name}
                          </span>
                          {rating ? <span className="shrink-0 text-2xs tabular-nums text-fg-3">{rating}</span> : null}
                        </div>
                      );
                    })}
                  </div>

                  {/* Result: each side's score beside its name, then the outcome for the user and the Elo change */}
                  <div className="flex items-center gap-2.5">
                    <div className={`w-3 space-y-1 text-center text-xs font-bold leading-4 tabular-nums ${isWin ? 'text-win' : isDraw ? 'text-fg-2' : 'text-loss'}`} aria-hidden="true">
                      <div>{sideScore(game.result, 'white') ?? '–'}</div>
                      <div>{sideScore(game.result, 'black') ?? '–'}</div>
                    </div>
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                        isWin
                          ? 'bg-win text-canvas shadow-[0_2.5px_0_var(--win-lip)]'
                          : isDraw
                          ? 'bg-draw text-canvas shadow-[0_2.5px_0_var(--draw-lip)]'
                          : 'bg-loss text-canvas shadow-[0_2.5px_0_var(--loss-lip)]'
                      }`}
                      role="img"
                      aria-label={isWin ? t('Win') : isDraw ? t('Draw') : t('Loss')}
                      title={isWin ? t('Win') : isDraw ? t('Draw') : t('Loss')}
                    >
                      {isWin ? <Plus className="h-4 w-4" strokeWidth={3} /> : isDraw ? <Equal className="h-4 w-4" strokeWidth={3} /> : <Minus className="h-4 w-4" strokeWidth={3} />}
                    </span>
                    {(() => {
                      const diff = game.userColor ? ratingDiffOf(game.pgn, game.userColor) : null;
                      if (diff === null) return null;
                      return (
                        <CursorTip content={t('Your rating change from this game on {platform}.', { platform: platformLabel(game.platform) })}>
                          <span className={`text-xs font-semibold tabular-nums ${diff > 0 ? 'text-win' : diff < 0 ? 'text-loss' : 'text-fg-3'}`}>{formatRatingDiff(diff)}</span>
                        </CursorTip>
                      );
                    })()}
                  </div>

                  {/* Repertoire: its name, then how the game went against it */}
                  <div className="min-w-0 space-y-1">
                    {(() => {
                      const m = game.repertoireMatch;
                      if (!m || m.status === 'off-book') {
                        return (
                          <CursorTip
                            title={t('Off-book')}
                            content={
                              game.userColor
                                ? t('None of your {color} repertoires starts the way this game did, so it could not be checked against your preparation.', { color: game.userColor === 'white' ? t('White') : t('Black') })
                                : t('None of your accounts played this game, so it is not checked against your repertoire.')
                            }
                            className="inline-flex"
                          >
                            <span className="flex items-center gap-1.5 text-xs text-fg-3">
                              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-fg-3" aria-hidden="true" />
                              {t('Off-book')}
                            </span>
                          </CursorTip>
                        );
                      }
                      const move = moveLabel(m.deviationPly, m.playedMove);
                      const status =
                        m.status === 'in-book'
                          ? {
                              tone: 'win',
                              label: t('In book'),
                              detail: m.bookPlies ? tp(Math.ceil(m.bookPlies / 2), '{n} move', '{n} moves') : '',
                              title: t('In book'),
                              tip: t('The game followed this repertoire until your prepared moves ran out.'),
                            }
                          : m.status === 'opp-off-book'
                            ? {
                                tone: 'warn',
                                label: t('Opp. off-book'),
                                detail: m.deviationPly ? t('move {n}', { n: Math.ceil(m.deviationPly / 2) }) : '',
                                title: t('Opp. off-book'),
                                tip: t('Your opponent played {move}, a move your repertoire has no answer for. Up to there you were still in your preparation. Open the game to add a reply.', { move }),
                              }
                            : {
                                tone: 'loss',
                                label: t('You left the book'),
                                detail: m.deviationPly ? t('move {n}', { n: Math.ceil(m.deviationPly / 2) }) : '',
                                title: t('You left the book'),
                                tip: m.preparedMove
                                  ? t('You played {move}, but your repertoire prepares {prepared} here. This position is worth drilling again.', { move, prepared: m.preparedMove })
                                  : t('The game left your repertoire at this point.'),
                              };
                      const tone = status.tone === 'win' ? 'text-win' : status.tone === 'warn' ? 'text-warn' : 'text-loss';
                      const dot = status.tone === 'win' ? 'bg-win' : status.tone === 'warn' ? 'bg-warn' : 'bg-loss';
                      return (
                        <>
                          <p className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-fg">
                            <BookOpen className="h-3.5 w-3.5 shrink-0 text-fg-3" aria-hidden="true" />
                            <span className="truncate">{m.repertoireName}</span>
                          </p>
                          <CursorTip title={status.title} content={status.tip} className="mt-1 mr-2.5 inline-flex max-w-full">
                            <span className="flex min-w-0 items-center gap-1.5 text-2xs">
                              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} aria-hidden="true" />
                              <span className={`font-semibold ${tone}`}>{status.label}</span>
                              {status.detail && <span className="text-fg-3">{status.detail}</span>}
                            </span>
                          </CursorTip>
                        </>
                      );
                    })()}
                    {isReviewed && (
                      <CursorTip
                        title={t('Reviewed')}
                        content={t('The engine has reviewed this game. Accuracy: White {white}%, Black {black}%. Open it to see every move graded.', { white: reviewMeta?.whiteAccuracy ?? 0, black: reviewMeta?.blackAccuracy ?? 0 })}
                        className="mt-1 inline-flex"
                      >
                        <span className="flex items-center gap-1 text-2xs text-fg-3">
                          <CheckCircle2 className="h-3 w-3 shrink-0 text-win" aria-hidden="true" />
                          {t('Reviewed ({white}% / {black}%)', { white: reviewMeta?.whiteAccuracy ?? 0, black: reviewMeta?.blackAccuracy ?? 0 })}
                        </span>
                      </CursorTip>
                    )}
                  </div>

                  {/* Column 4: Date */}
                  <div className="text-right text-xs tabular-nums text-fg-2">{game.date}</div>

                  {/* Column 5: Action Button */}
                  <div className="flex items-center justify-end">
                    {isReviewed ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActivePreviewGame(game);
                          setPreviewPly(0);
                        }}
                        className="flex w-[9.5rem] min-h-[2.625rem] items-center justify-center gap-1.5 btn-tactile px-3 py-2 text-[13px] cursor-pointer"
                        title={t('Review ready to view instantly')}
                      >
                        <BarChart3 className="h-3.5 w-3.5" />
                        <span>{t('View Review')}</span>
                      </button>
                    ) : game.repertoireMatch?.status === 'mistake' || game.repertoireMatch?.status === 'deviated' ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActivePreviewGame(game);
                          setPreviewPly(game.repertoireMatch?.deviationPly || 0);
                        }}
                        className="flex w-[9.5rem] min-h-[2.625rem] items-center justify-center gap-1.5 rounded-xl border border-fg/10 bg-fg/5 hover:bg-fg/10 px-3 py-2 text-[13px] font-semibold text-fg transition-colors cursor-pointer"
                      >
                        <BarChart3 className="h-3.5 w-3.5 text-ink" />
                        <span>{t('Open game')}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActivePreviewGame(game);
                          setPreviewPly(0);
                        }}
                        className="flex w-[9.5rem] min-h-[2.625rem] items-center justify-center gap-1.5 btn-tactile px-3 py-2 text-[13px] cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>{t('Open game')}</span>
                      </button>
                    )}
                  </div>

                </div>
              );
            })
          )}
        </div>
        </div>
      </div>

      {/* MOBILE GAMES CARD LIST (< md) */}
      {!needsAccount && (
        <div className="md:hidden space-y-2.5">
          {filteredGames.length === 0 ? (
            <div className="rounded-2xl border border-fg/[0.08] bg-surface py-12 text-center text-sm text-fg-2">
              {isSyncing ? (
                <div className="flex flex-col items-center gap-2">
                  <Loader2 className="h-6 w-6 animate-spin text-ink" />
                  <span>{t('Syncing games from Lichess & Chess.com...')}</span>
                </div>
              ) : (
                t('No games found matching the selected filters.')
              )}
            </div>
          ) : (
            filteredGames.slice(0, 40).map((game) => {
              const gameKey = getGameReviewKey(game);
              const reviewMeta = reviewedGames[gameKey];
              const isReviewed = Boolean(reviewMeta);
              const isWin =
                (game.userColor === 'white' && game.result === '1-0') ||
                (game.userColor === 'black' && game.result === '0-1');
              const isDraw = game.result === '1/2-1/2';
              const tc = timeClassOf(game.timeControl);
              const TcIcon = TIME_CLASS_ICONS[tc];
              const tcName = game.timeControl ? t(TIME_CLASSES.find((c) => c.id === tc)?.label ?? '') : 'PGN';
              const wScore = game.result === '1-0' ? '1' : game.result === '0-1' ? '0' : '½';
              const bScore = game.result === '0-1' ? '1' : game.result === '1-0' ? '0' : '½';
              const m = game.repertoireMatch;

              return (
                <div
                  key={`m-${game.id}`}
                  onClick={() => {
                    setActivePreviewGame(game);
                    setPreviewPly(m && (m.status === 'mistake' || m.status === 'deviated') ? m.deviationPly || 0 : 0);
                  }}
                  className="rounded-2xl border border-line bg-surface p-3.5 space-y-2.5 active:bg-raised transition-colors cursor-pointer"
                >
                  {/* Top: Platform + TimeClass + Date | Score + 3D Outcome Badge */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2 text-xs text-fg-2">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-line bg-sunken">
                        <PlatformLogo platform={game.platform} size={13} />
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-fg">
                        {game.timeControl && <TcIcon className="h-3 w-3 text-fg-2" aria-hidden="true" />}
                        <span>{tcName}</span>
                      </span>
                      {clockLabel(game.timeControl) && (
                        <span className="text-2xs tabular-nums text-fg-3">{clockLabel(game.timeControl)}</span>
                      )}
                      <span className="text-2xs tabular-nums text-fg-3">· {game.date}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <div className="flex flex-col items-center text-[11px] font-bold leading-none tabular-nums text-fg-2">
                        <span>{wScore}</span>
                        <span>{bScore}</span>
                      </div>
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                          isWin
                            ? 'bg-win text-canvas shadow-[0_2.5px_0_var(--win-lip)]'
                            : isDraw
                            ? 'bg-draw text-canvas shadow-[0_2.5px_0_var(--draw-lip)]'
                            : 'bg-loss text-canvas shadow-[0_2.5px_0_var(--loss-lip)]'
                        }`}
                      >
                        {isWin ? <Plus className="h-3.5 w-3.5" strokeWidth={3} /> : isDraw ? <Equal className="h-3.5 w-3.5" strokeWidth={3} /> : <Minus className="h-3.5 w-3.5" strokeWidth={3} />}
                      </span>
                    </div>
                  </div>

                  {/* Middle: White & Black players */}
                  <div className="space-y-1">
                    {(['white', 'black'] as const).map((side) => {
                      const name = side === 'white' ? game.white : game.black;
                      const rating = side === 'white' ? game.whiteRating : game.blackRating;
                      const mine = game.userColor === side;
                      return (
                        <div key={side} className="flex min-w-0 items-center gap-2 text-xs">
                          <span
                            className={`h-2.5 w-2.5 shrink-0 rounded-full border ${
                              side === 'white' ? 'border-side-b/40 bg-side-w' : 'border-side-w/50 bg-side-b'
                            }`}
                          />
                          <span className={`truncate ${mine ? 'font-bold text-fg' : 'text-fg-2'}`} translate="no">
                            {name}
                          </span>
                          {rating ? <span className="shrink-0 text-2xs tabular-nums text-fg-3">{rating}</span> : null}
                        </div>
                      );
                    })}
                  </div>

                  {/* Bottom: Repertoire / Opening + Review button */}
                  <div className="flex items-center justify-between gap-2 border-t border-line/60 pt-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-fg-2">
                        {m && m.status !== 'off-book' ? m.repertoireName : game.opening || t('Opening')}
                      </p>
                      {isReviewed && (
                        <span className="mt-0.5 inline-flex items-center gap-1 text-2xs text-fg-3">
                          <CheckCircle2 className="h-3 w-3 shrink-0 text-win" aria-hidden="true" />
                          {t('Reviewed ({white}% / {black}%)', { white: reviewMeta?.whiteAccuracy ?? 0, black: reviewMeta?.blackAccuracy ?? 0 })}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActivePreviewGame(game);
                        setPreviewPly(m && (m.status === 'mistake' || m.status === 'deviated') ? m.deviationPly || 0 : 0);
                      }}
                      className={`flex min-h-[2.375rem] shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-bold cursor-pointer ${
                        isReviewed || !(m?.status === 'mistake' || m?.status === 'deviated')
                          ? 'btn-tactile'
                          : 'border border-fg/10 bg-fg/5 text-fg'
                      }`}
                    >
                      {isReviewed ? (
                        <>
                          <BarChart3 className="h-3.5 w-3.5" />
                          <span>{t('View Review')}</span>
                        </>
                      ) : m?.status === 'mistake' || m?.status === 'deviated' ? (
                        <>
                          <BarChart3 className="h-3.5 w-3.5 text-ink" />
                          <span>{t('Open game')}</span>
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          <span>{t('Open game')}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* IMPORT GAMES FROM PGN MODAL (SCREENSHOT 4) */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {showPgnModal && (
          <div className="fixed inset-0 z-[120] flex items-start justify-center bg-scrim backdrop-blur-md p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              role="dialog"
              aria-modal="true"
              aria-label={t('Import games from PGN')}
              className="relative w-full max-w-[540px] rounded-2xl border border-fg/10 bg-surface p-6 shadow-2xl text-fg my-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                aria-label={t('Close')}
                onClick={() => setShowPgnModal(false)}
                className="absolute top-5 right-5 text-fg-2 hover:text-fg transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="mb-4">
                <h2 className="text-xl font-bold text-fg tracking-tight">
                  {t('Import games from PGN')}
                </h2>
                <p className="text-xs text-fg-2 mt-1 leading-snug">
                  {t('For games played anywhere else - Chessiverse, over the board, another site. They are checked against your repertoire like your synced games.')}
                </p>
              </div>

              <div role="group" aria-label={t('Source')} className="seg-track mb-4 w-full">
                {(['pgn', 'otb'] as const).map((s) => (
                  <button key={s} type="button" aria-pressed={importFrom === s} onClick={() => setImportFrom(s)} className={`seg-tab h-8 flex-1 text-xs ${importFrom === s ? 'seg-tab-active' : ''}`}>
                    {s === 'pgn' ? t('PGN') : 'chess-results.com'}
                  </button>
                ))}
              </div>

              {importFrom === 'otb' && (
                <div className="mb-5">
                  <PgnSourcePanel mode="otb" value={otb} onChange={setOtb} />
                </div>
              )}

              {importFrom === 'pgn' && (<>
              {/* PGN Textarea */}
              <div className="mb-3">
                <span className="block text-2xs font-bold text-fg-2 mb-1">
                  PGN
                </span>
                <textarea
                  value={importPgnText}
                  onChange={(e) => {
                    setImportPgnText(e.target.value);
                    setImportError(null);
                  }}
                  placeholder={t('Paste one or more games, or upload a .pgn file below...')}
                  rows={5}
                  className="w-full rounded-xl border border-ink/40 bg-canvas p-3 font-mono text-xs text-fg placeholder-fg-3 outline-none focus:border-ink"
                />
              </div>

              {/* File Upload Line */}
              <div className="flex items-center justify-between text-xs text-fg-2 mb-5">
                <span>{pgnGameCount > 0 ? tp(pgnGameCount, '{n} game', '{n} games') : t('No game detected yet.')}</span>
                <label className="flex items-center gap-1.5 rounded-xl border border-fg/10 bg-fg/5 px-3 py-1.5 text-xs font-semibold text-fg hover:bg-fg/10 cursor-pointer transition-colors">
                  <span>{t('Choose File')}</span>
                  <input
                    type="file"
                    accept=".pgn"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onload = (evt) => setImportPgnText(String(evt.target?.result || ''));
                        reader.readAsText(file);
                      }
                    }}
                  />
                </label>
              </div>

              {/* Which side did you play? */}
              <div className="mb-5">
                <span className="block text-xs font-bold text-fg mb-2">
                  {t('Which side did you play?')}
                </span>
                <div className="grid grid-cols-3 gap-2.5">
                  {/* Option 1: White */}
                  <button
                    type="button"
                    aria-pressed={importSide === 'white'}
                    onClick={() => setImportSide('white')}
                    className={`rounded-xl border p-3 text-center cursor-pointer transition ${
                      importSide === 'white'
                        ? 'border-ink bg-ink/10 text-fg'
                        : 'border-fg/10 bg-fg/5 text-fg-2 hover:border-fg/20'
                    }`}
                  >
                    <div className="mx-auto mb-1 h-3.5 w-3.5 rounded-full bg-raised" />
                    <span className="block text-xs font-bold text-fg">{t('White')}</span>
                    <span className="block text-2xs text-fg-2">{t('In every game')}</span>
                  </button>

                  {/* Option 2: Black */}
                  <button
                    type="button"
                    aria-pressed={importSide === 'black'}
                    onClick={() => setImportSide('black')}
                    className={`rounded-xl border p-3 text-center cursor-pointer transition ${
                      importSide === 'black'
                        ? 'border-ink bg-ink/10 text-fg'
                        : 'border-fg/10 bg-fg/5 text-fg-2 hover:border-fg/20'
                    }`}
                  >
                    <div className="mx-auto mb-1 h-3.5 w-3.5 rounded-full border border-line-strong bg-transparent" />
                    <span className="block text-xs font-bold text-fg">{t('Black')}</span>
                    <span className="block text-2xs text-fg-2">{t('In every game')}</span>
                  </button>

                  {/* Option 3: By Name */}
                  <button
                    type="button"
                    aria-pressed={importSide === 'by_name'}
                    onClick={() => setImportSide('by_name')}
                    className={`rounded-xl border p-3 text-center cursor-pointer transition-colors ${
                      importSide === 'by_name'
                        ? 'border-ink bg-ink/10 text-fg'
                        : 'border-fg/10 bg-fg/5 text-fg-2 hover:border-fg/20'
                    }`}
                  >
                    <User className="mx-auto mb-1 h-3.5 w-3.5 text-fg" />
                    <span className="block text-xs font-bold text-fg">{t('By name')}</span>
                    <span className="block text-2xs text-fg-2">{t('From the players')}</span>
                  </button>
                </div>
              </div>

              </>)}

              {importError && <p role="alert" className="mb-4 text-xs text-loss">{importError}</p>}

              {/* Bottom Actions */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-fg/[0.06]">
                <button
                  type="button"
                  onClick={() => setShowPgnModal(false)}
                  className="rounded-xl border border-fg/10 bg-raised px-5 py-2.5 text-xs font-semibold text-fg hover:bg-line transition-colors cursor-pointer"
                >
                  {t('Cancel')}
                </button>
                <button
                  type="button"
                  onClick={handleImportPgn}
                  disabled={importFrom === 'pgn' ? !importPgnText.trim() : !otb}
                  className="rounded-xl bg-ink hover:bg-ink disabled:opacity-50 px-6 py-2.5 text-xs font-bold text-on-ink transition-colors active:scale-[0.98] cursor-pointer"
                >
                  {t('Import')}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* CHESS.COM STYLE FULL GAME REVIEW MODAL */}
      {/* ========================================================================= */}
      {showSheet && (
        <ScoresheetDialog
          onClose={() => setShowSheet(false)}
          onSaved={(game) => {
            setShowSheet(false);
            loadStoredGames().catch(() => {});
            setActivePreviewGame({ ...game, userColor: game.userSide ?? null });
          }}
        />
      )}

      <AnimatePresence>
        {activePreviewGame && (
          <GameReviewModal
            game={activePreviewGame}
            userColor={activePreviewGame.userColor ?? undefined}
            dag={dag}
            activeRepertoire={
              repertoires.find(
                (r) => r.name === activePreviewGame.repertoireMatch?.repertoireName
              ) || repertoires[0]
            }
            repertoireMatch={activePreviewGame.repertoireMatch}
            onClose={() => setActivePreviewGame(null)}
            onAddToTraining={onAddToTraining}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/** A filter in the bar above the games: one look for every browser, highlighted while it filters. */
function FilterSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  const active = value !== 'all';
  return (
    <div className="relative">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`h-8 cursor-pointer appearance-none rounded-lg border bg-surface pl-3 pr-8 font-sans text-xs font-medium leading-none transition-colors hover:border-line-strong focus-visible:border-ink ${
          active ? 'border-ink/50 bg-ink/10 text-fg' : 'border-line text-fg-2'
        }`}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-fg-3" aria-hidden="true" />
    </div>
  );
}
