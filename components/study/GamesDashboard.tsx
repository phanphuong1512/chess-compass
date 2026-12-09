'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  RefreshCw,
  Upload,
  Settings2,
  ExternalLink,
  ChevronDown,
  Check,
  X,
  Trash2,
  Plus,
  Loader2,
  AlertTriangle,
  Lightbulb,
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
  Zap,
} from 'lucide-react';
import { Chess } from 'chess.js';
import type { Repertoire, ImportedGame, DeviationReport, FSRSCard } from '@/types/chess';
import { fetchLichessGames } from '@/lib/api/lichess';
import { fetchChessComGames } from '@/lib/api/chesscom';
import { PlatformLogo } from '@/components/icons/PlatformIcons';
import { RepertoireDAG, fenToNodeId, STARTING_FEN } from '@/lib/chess/dag';
import { createCard } from '@/lib/fsrs/scheduler';
import { db } from '@/lib/db';
import { getGameReviewKey } from '@/lib/chess/gameReview';
import ChessBoard from './ChessBoard';
import GameReviewModal from './GameReviewModal';

interface ConnectedAccount {
  id: string;
  platform: 'lichess' | 'chesscom';
  username: string;
  lastSynced: number;
}

interface GamesDashboardProps {
  repertoires: Repertoire[];
  allEdges: any[];
  allNodes: any[];
  onAddToTraining: (nodeId: string) => void;
}

interface AnalyzedGame extends ImportedGame {
  userColor: 'white' | 'black';
  repertoireMatch?: {
    repertoireName: string;
    status: 'in-book' | 'off-book' | 'opp-off-book' | 'mistake' | 'deviated';
    deviationPly?: number;
    playedMove?: string;
    preparedMove?: string;
    isTrained?: boolean;
  };
}

export default function GamesDashboard({
  repertoires,
  allEdges,
  allNodes,
  onAddToTraining,
}: GamesDashboardProps) {
  // Connected Accounts
  const [accounts, setAccounts] = useState<ConnectedAccount[]>([]);

  // Selected account filter: 'all' or account.id
  const [selectedAccountId, setSelectedAccountId] = useState<string>('all');
  const [showAccountsDropdown, setShowAccountsDropdown] = useState(false);

  // New account form inside dropdown
  const [newPlatform, setNewPlatform] = useState<'lichess' | 'chesscom'>('lichess');
  const [newUsername, setNewUsername] = useState('');
  const [isAddingAccount, setIsAddingAccount] = useState(false);

  // PGN Import Modal
  const [showPgnModal, setShowPgnModal] = useState(false);
  const [importPgnText, setImportPgnText] = useState('');
  const [importSide, setImportSide] = useState<'white' | 'black' | 'by_name'>('white');

  // Active game preview modal
  const [activePreviewGame, setActivePreviewGame] = useState<AnalyzedGame | null>(null);
  const [previewPly, setPreviewPly] = useState(0);

  // Syncing & Games states
  const [isSyncing, setIsSyncing] = useState(false);
  const [games, setGames] = useState<ImportedGame[]>([]);
  const [lastSyncTime, setLastSyncTime] = useState<number>(Date.now() - 20 * 3600 * 1000);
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

  // Load saved accounts from localStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('cc_connected_accounts') || localStorage.getItem('gma_connected_accounts');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) setAccounts(parsed);
        } catch {}
      }
    }
  }, []);

  // Save accounts to localStorage
  const saveAccounts = (newAccs: ConnectedAccount[]) => {
    setAccounts(newAccs);
    if (typeof window !== 'undefined') {
      localStorage.setItem('cc_connected_accounts', JSON.stringify(newAccs));
      localStorage.setItem('gma_connected_accounts', JSON.stringify(newAccs));
    }
  };

  // Live Sync Games from Lichess & Chess.com
  const syncGames = useCallback(async (accountsList = accounts) => {
    setIsSyncing(true);
    const fetched: ImportedGame[] = [];

    for (const acc of accountsList) {
      try {
        if (acc.platform === 'lichess') {
          const lGames = await fetchLichessGames(acc.username, 40);
          fetched.push(...lGames);
        } else if (acc.platform === 'chesscom') {
          const cGames = await fetchChessComGames(acc.username, 2);
          fetched.push(...cGames);
        }
      } catch (err) {
        console.warn(`Error syncing games for ${acc.username}:`, err);
      }
    }

    if (fetched.length > 0) {
      // Sort newest first
      fetched.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setGames(fetched);
      setLastSyncTime(Date.now());
      // Save to Dexie
      try {
        for (const g of fetched.slice(0, 50)) {
          await db.games.put(g);
        }
      } catch {}
    } else {
      // Try loading from local Dexie database if offline
      const stored = await db.games.toArray();
      if (stored.length > 0) {
        setGames(stored);
      }
    }

    setIsSyncing(false);
  }, [accounts]);

  // Initial sync on mount
  useEffect(() => {
    syncGames();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Analyze games against active repertoires
  const analyzedGames: AnalyzedGame[] = useMemo(() => {
    return games.map((game) => {
      // Find matching user account dynamically
      const matchedAcc = accounts.find(
        (a) =>
          game.white.toLowerCase() === a.username.toLowerCase() ||
          game.black.toLowerCase() === a.username.toLowerCase() ||
          game.white.toLowerCase().includes(a.username.toLowerCase()) ||
          game.black.toLowerCase().includes(a.username.toLowerCase())
      );
      const username = matchedAcc?.username.toLowerCase() || '';
      const isUserWhite = username ? game.white.toLowerCase().includes(username) : true;
      const userColor: 'white' | 'black' = isUserWhite ? 'white' : 'black';

      // Find best matching repertoire for this user color
      const matchingReps = repertoires.filter((r) => r.color === userColor);
      let repMatch: AnalyzedGame['repertoireMatch'] = {
        repertoireName: userColor === 'white' ? 'My White openings' : 'My Black openings',
        status: 'off-book',
      };

      if (matchingReps.length > 0) {
        // Walk game moves against DAG
        try {
          const c = new Chess();
          c.loadPgn(game.pgn);
          const history = c.history({ verbose: true });

          const walk = new Chess();
          let inBookPlies = 0;
          let activeRep = matchingReps[0];

          for (let ply = 0; ply < Math.min(history.length, 20); ply++) {
            const mv = history[ply];
            const fen = walk.fen();
            const nodeId = fenToNodeId(fen);

            const repEdges = allEdges.filter((e) => e.fromNodeId === nodeId);
            const isUserTurn = (userColor === 'white' && walk.turn() === 'w') || (userColor === 'black' && walk.turn() === 'b');

            if (repEdges.length === 0) {
              if (inBookPlies >= 4) {
                if (isUserTurn) {
                  repMatch = {
                    repertoireName: activeRep.name,
                    status: 'deviated',
                    deviationPly: ply + 1,
                    playedMove: mv.san,
                  };
                } else {
                  repMatch = {
                    repertoireName: activeRep.name,
                    status: 'opp-off-book',
                    deviationPly: ply + 1,
                    playedMove: mv.san,
                  };
                }
              }
              break;
            }

            const matchingEdge = repEdges.find((e) => e.san === mv.san);
            if (matchingEdge) {
              inBookPlies++;
              const matchedRep = repertoires.find((r) => r.id === matchingEdge.repertoireId);
              if (matchedRep) activeRep = matchedRep;
              walk.move(mv.san);
            } else {
              if (isUserTurn) {
                repMatch = {
                  repertoireName: activeRep.name,
                  status: 'mistake',
                  deviationPly: ply + 1,
                  playedMove: mv.san,
                  preparedMove: repEdges[0]?.san,
                  isTrained: false,
                };
              } else {
                repMatch = {
                  repertoireName: activeRep.name,
                  status: 'opp-off-book',
                  deviationPly: ply + 1,
                  playedMove: mv.san,
                };
              }
              break;
            }
          }

          if (inBookPlies >= 6 && repMatch.status === 'off-book') {
            repMatch = {
              repertoireName: activeRep.name,
              status: 'in-book',
            };
          }
        } catch {
          // fallback
        }
      }

      return {
        ...game,
        userColor,
        repertoireMatch: repMatch,
      };
    });
  }, [games, accounts, repertoires, allEdges]);

  // Filtered games list
  const filteredGames = useMemo(() => {
    const selectedAcc =
      selectedAccountId !== 'all' ? accounts.find((a) => a.id === selectedAccountId) : null;

    return analyzedGames.filter((g) => {
      if (selectedAcc) {
        const u = selectedAcc.username.toLowerCase();
        if (!g.white.toLowerCase().includes(u) && !g.black.toLowerCase().includes(u)) {
          return false;
        }
      }
      // Platform filter
      if (filterPlatform !== 'all' && g.platform !== filterPlatform) return false;
      // Color filter
      if (filterColor !== 'all' && g.userColor !== filterColor) return false;
      // Time control filter
      if (filterTimeControl !== 'all') {
        const tc = (g.timeControl || '').toLowerCase();
        if (!tc.includes(filterTimeControl.toLowerCase())) return false;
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
    });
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
    if (diffHours < 1) return 'just now';
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.round(diffHours / 24);
    return `${diffDays}d ago`;
  };

  // Add Account handler
  const handleAddAccount = async () => {
    if (!newUsername.trim()) return;
    setIsAddingAccount(true);
    const newAcc: ConnectedAccount = {
      id: String(Date.now()),
      platform: newPlatform,
      username: newUsername.trim(),
      lastSynced: Date.now(),
    };
    const updated = [...accounts, newAcc];
    saveAccounts(updated);
    setNewUsername('');
    setIsAddingAccount(false);
    setShowAccountsDropdown(false);
    // Trigger immediate sync with newly added accounts list
    syncGames(updated);
  };

  // Delete Account handler
  const handleDeleteAccount = (id: string) => {
    const updated = accounts.filter((a) => a.id !== id);
    saveAccounts(updated);
  };

  // Handle PGN Import from modal
  const handleImportPgn = () => {
    if (!importPgnText.trim()) return;
    try {
      const c = new Chess();
      c.loadPgn(importPgnText);
      const headers = c.header();
      const newGame: ImportedGame = {
        id: `pgn_import_${Date.now()}`,
        platform: 'lichess',
        pgn: importPgnText,
        white: headers.White || 'Player 1',
        black: headers.Black || 'Player 2',
        result: headers.Result || '*',
        date: headers.Date || new Date().toISOString().split('T')[0],
      };
      setGames((prev) => [newGame, ...prev]);
      setShowPgnModal(false);
      setImportPgnText('');
    } catch (err) {
      alert('Could not parse PGN. Please verify the format.');
    }
  };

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

  return (
    <div className="w-full max-w-[1400px] mx-auto px-6 py-6 select-none space-y-6">
      {/* ========================================================================= */}
      {/* HEADER: YOUR GAMES + SYNC / IMPORT PGN / ACCOUNTS (SCREENSHOT 3) */}
      {/* ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">

          <div>
            <h2 className="font-narrow text-2xl font-bold text-fg">Your games</h2>
            <p className="text-xs text-fg-2 mt-0.5">
              {games.length > 0 ? `${games.length} games, synced ${formatTimeAgo(lastSyncTime)}` : 'No games synced yet'}
            </p>
          </div>
        </div>

        {/* Top Right Action Buttons */}
        <div className="flex items-center gap-2.5 self-start sm:self-auto relative">
          {/* 1. Sync Button */}
          <button
            type="button"
            onClick={() => syncGames()}
            disabled={isSyncing}
            className="flex items-center gap-1.5 rounded-xl border border-fg/10 bg-fg/5 hover:bg-fg/10 px-3.5 py-2 text-xs font-semibold text-fg transition-colors active:scale-[0.98] cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-fg ${isSyncing ? 'animate-spin text-ink' : ''}`} />
            <span>Sync</span>
          </button>

          {/* 2. Import PGN Button */}
          <button
            type="button"
            onClick={() => setShowPgnModal(true)}
            className="flex items-center gap-1.5 rounded-xl border border-fg/10 bg-fg/5 hover:bg-fg/10 px-3.5 py-2 text-xs font-semibold text-fg transition-colors active:scale-[0.98] cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 text-fg" />
            <span>Import PGN</span>
          </button>

          {/* 3. Accounts Button & Dropdown (Screenshot 5) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowAccountsDropdown(!showAccountsDropdown)}
              className="flex items-center gap-1.5 rounded-xl border border-fg/10 bg-fg/5 hover:bg-fg/10 px-3.5 py-2 text-xs font-semibold text-fg transition-colors active:scale-[0.98] cursor-pointer"
            >
              <Settings2 className="h-3.5 w-3.5 text-fg" />
              <span>Accounts</span>
              <span className="rounded-md bg-ink/20 px-1 py-0.2 text-2xs font-bold text-ink">
                All
              </span>
            </button>

            {/* ACCOUNTS DROPDOWN (SCREENSHOT 5) */}
            <AnimatePresence>
              {showAccountsDropdown && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 8 }}
                  className="absolute right-0 top-11 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-fg/10 bg-surface p-4 shadow-2xl text-fg"
                >
                  <span className="block text-2xs font-bold text-fg-2 mb-2.5">
                    SHOW GAMES FROM
                  </span>

                  {/* All Accounts Option */}
                  <div
                    onClick={() => {
                      setSelectedAccountId('all');
                      setShowAccountsDropdown(false);
                    }}
                    className="flex items-center gap-2.5 rounded-xl bg-fg/5 p-2 px-3 hover:bg-fg/10 transition-colors cursor-pointer mb-2"
                  >
                    <Check className="h-4 w-4 text-ink" />
                    <span className="text-xs font-semibold text-fg">All accounts</span>
                  </div>

                  {/* Connected Accounts List */}
                  <div className="space-y-1 mb-3">
                    {accounts.map((acc) => (
                      <div
                        key={acc.id}
                        className="flex items-center justify-between gap-2 rounded-xl p-2 px-3 hover:bg-fg/5 transition-colors group"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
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
                              synced {formatTimeAgo(acc.lastSynced)}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteAccount(acc.id)}
                          className="text-fg-3 hover:text-loss transition-colors p-1 shrink-0"
                          title="Delete account"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Add New Account Form */}
                  <div className="border-t border-fg/[0.08] pt-3">
                    <div className="flex gap-1.5 items-center min-w-0">
                      <select
                        aria-label="Platform"

                        value={newPlatform}
                        onChange={(e) => setNewPlatform(e.target.value as any)}
                        className="shrink-0 rounded-xl border border-fg/10 bg-canvas px-2 py-1.5 text-xs text-fg outline-none cursor-pointer"
                      >
                        <option value="lichess">Lichess</option>
                        <option value="chesscom">Chess.com</option>
                      </select>

                      <input
                        type="text"
                        value={newUsername}
                        onChange={(e) => setNewUsername(e.target.value)}
                        placeholder="Username"
                        onKeyDown={(e) => e.key === 'Enter' && handleAddAccount()}
                        className="flex-1 min-w-0 w-full rounded-xl border border-fg/10 bg-canvas px-2.5 py-1.5 text-xs text-fg placeholder-fg-3 outline-none focus:border-ink/70"
                      />

                      <button
                        type="button"
                        onClick={handleAddAccount}
                        disabled={!newUsername.trim() || isAddingAccount}
                        className="shrink-0 flex h-7 w-7 items-center justify-center rounded-xl bg-ink text-on-ink hover:bg-ink disabled:opacity-50 transition-colors cursor-pointer"
                        title="Add account"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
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
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {/* Filter: Repertoire */}
        <select
          aria-label="Filter by repertoire"

          value={filterRepertoire}
          onChange={(e) => setFilterRepertoire(e.target.value)}
          className="rounded-xl border border-fg/10 bg-surface px-3 py-1.5 text-xs text-fg hover:text-fg outline-none cursor-pointer"
        >
          <option value="all">Repertoire</option>
          {repertoires.map((r) => (
            <option key={r.id} value={r.name}>{r.name}</option>
          ))}
        </select>

        {/* Filter: Color */}
        <select
          aria-label="Filter by colour"

          value={filterColor}
          onChange={(e) => setFilterColor(e.target.value)}
          className="rounded-xl border border-fg/10 bg-surface px-3 py-1.5 text-xs text-fg hover:text-fg outline-none cursor-pointer"
        >
          <option value="all">Color</option>
          <option value="white">White</option>
          <option value="black">Black</option>
        </select>

        {/* Filter: Result */}
        <select
          aria-label="Filter by result"

          value={filterResult}
          onChange={(e) => setFilterResult(e.target.value)}
          className="rounded-xl border border-fg/10 bg-surface px-3 py-1.5 text-xs text-fg hover:text-fg outline-none cursor-pointer"
        >
          <option value="all">Result</option>
          <option value="win">Wins</option>
          <option value="loss">Losses</option>
          <option value="draw">Draws</option>
        </select>

        {/* Filter: Platform */}
        <select
          aria-label="Filter by platform"

          value={filterPlatform}
          onChange={(e) => setFilterPlatform(e.target.value)}
          className="rounded-xl border border-fg/10 bg-surface px-3 py-1.5 text-xs text-fg hover:text-fg outline-none cursor-pointer"
        >
          <option value="all">Platform</option>
          <option value="lichess">Lichess</option>
          <option value="chesscom">Chess.com</option>
        </select>

        {/* Filter: Time Control */}
        <select
          aria-label="Filter by time control"

          value={filterTimeControl}
          onChange={(e) => setFilterTimeControl(e.target.value)}
          className="rounded-xl border border-fg/10 bg-surface px-3 py-1.5 text-xs text-fg hover:text-fg outline-none cursor-pointer"
        >
          <option value="all">Time control</option>
          <option value="blitz">Blitz (3-5 min)</option>
          <option value="rapid">Rapid (10-15 min)</option>
          <option value="bullet">Bullet (1-2 min)</option>
        </select>

        {/* Filter: Period */}
        <select
          aria-label="Filter by period"

          value={filterPeriod}
          onChange={(e) => setFilterPeriod(e.target.value)}
          className="rounded-xl border border-fg/10 bg-surface px-3 py-1.5 text-xs text-fg hover:text-fg outline-none cursor-pointer"
        >
          <option value="all">Period</option>
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
        </select>
      </div>

      {/* ========================================================================= */}
      {/* GAMES TABLE LIST (SCREENSHOT 3) */}
      {/* ========================================================================= */}
      <div className="rounded-2xl border border-fg/[0.08] bg-surface overflow-hidden">
        {/* Table Header */}
        <div className="grid grid-cols-12 gap-3 px-5 py-3 text-2xs font-bold text-fg-3 border-b border-fg/[0.06]">
          <span className="col-span-4">Players</span>
          <span className="col-span-2 text-center">Result</span>
          <span className="col-span-3">Repertoire</span>
          <span className="col-span-1">Date</span>
          <span className="col-span-2 text-right"><span className="sr-only">Action</span></span>
        </div>

        {/* Table Rows */}
        <div className="divide-y divide-fg/[0.04]">
          {filteredGames.length === 0 ? (
            <div className="py-12 text-center text-sm text-fg-2">
              {isSyncing ? (
                <div className="flex flex-col items-center gap-2">
                  <Loader2 className="h-6 w-6 animate-spin text-ink" />
                  <span>Syncing games from Lichess & Chess.com...</span>
                </div>
              ) : (
                'No games found matching the selected filters.'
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
                  className="grid grid-cols-12 gap-3 px-5 py-3.5 items-center hover:bg-fg/[0.03] transition-colors"
                >
                  {/* Column 1: Time control & Players */}
                  <div className="col-span-4 flex items-center gap-3">
                    {/* Time control & Platform badge */}
                    <div className="text-center w-14 shrink-0">
                      <Zap className="h-3 w-3 text-ink mx-auto mb-0.5" />
                      <span className="block text-2xs font-bold text-fg">
                        {game.timeControl || '5 min'}
                      </span>
                      <span className="inline-flex items-center justify-center gap-1 text-2xs text-fg-3">
                        <PlatformLogo platform={game.platform} size={11} />
                        <span>{game.platform === 'chesscom' ? 'Chess.com' : 'Lichess'}</span>
                      </span>
                    </div>

                    {/* Players */}
                    <div className="min-w-0">
                      {/* White player */}
                      <div className="flex items-center gap-1.5 text-xs truncate">
                        <span className="h-2 w-2 rounded-full border border-line-strong bg-raised shrink-0" />
                        <span className={`font-semibold truncate ${game.userColor === 'white' ? 'text-fg' : 'text-fg'}`}>
                          {game.white}
                        </span>
                        {game.whiteRating ? (
                          <span className="text-2xs text-fg-3">({game.whiteRating})</span>
                        ) : null}
                      </div>

                      {/* Black player */}
                      <div className="flex items-center gap-1.5 text-xs truncate mt-0.5">
                        <span className="h-2 w-2 rounded-full border border-line-strong bg-transparent shrink-0" />
                        <span className={`font-semibold truncate ${game.userColor === 'black' ? 'text-fg' : 'text-fg'}`}>
                          {game.black}
                        </span>
                        {game.blackRating ? (
                          <span className="text-2xs text-fg-3">({game.blackRating})</span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  {/* Column 2: Result */}
                  <div className="col-span-2 flex items-center justify-center gap-2">
                    <div
                      className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                        isWin
                          ? 'bg-win/20 text-win border border-win/30'
                          : isDraw
                            ? 'bg-fg-3/20 text-fg border border-line-strong/30'
                            : 'bg-loss/20 text-loss border border-loss/30'
                      }`}
                    >
                      {isWin ? '+' : isDraw ? '=' : '−'}
                    </div>
                    <span className="text-xs font-mono font-bold text-fg">
                      {game.result}
                    </span>
                  </div>

                  {/* Column 3: Repertoire & Deviation Badges */}
                  <div className="col-span-3 flex flex-wrap items-center gap-1.5 min-w-0">
                    {isReviewed && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-win/15 px-1.5 py-0.5 text-2xs font-bold text-win border border-win/30">
                        <CheckCircle2 className="h-3 w-3 text-win shrink-0" />
                        <span>Reviewed ({reviewMeta?.whiteAccuracy ?? 0}% / {reviewMeta?.blackAccuracy ?? 0}%)</span>
                      </span>
                    )}

                    {game.repertoireMatch?.status === 'off-book' ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-fg/5 px-2 py-0.5 text-2xs font-semibold text-fg-2 border border-fg/5">
                        ⊘ Off-book
                      </span>
                    ) : (
                      <>
                        <span className="text-xs font-bold text-fg truncate max-w-[140px] flex items-center" title={game.repertoireMatch?.repertoireName}>
                          <BookOpen className="h-3 w-3 text-ink shrink-0 inline mr-1" />
                          <span className="truncate">{game.repertoireMatch?.repertoireName}</span>
                        </span>

                        {game.repertoireMatch?.status === 'opp-off-book' && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-ink/15 px-1.5 py-0.5 text-2xs font-semibold text-ink border border-ink/30">
                            <Lightbulb className="h-3 w-3 text-ink shrink-0" />
                            <span>Opp. off-book</span>
                          </span>
                        )}

                        {game.repertoireMatch?.status === 'mistake' && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-loss/15 px-1.5 py-0.5 text-2xs font-semibold text-loss border border-loss/30">
                            <AlertTriangle className="h-3 w-3 text-loss shrink-0" />
                            <span>Mistake</span>
                          </span>
                        )}

                        {game.repertoireMatch?.status === 'deviated' && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-ink/15 px-1.5 py-0.5 text-2xs font-semibold text-ink border border-ink/30">
                            <AlertTriangle className="h-3 w-3 text-ink shrink-0" />
                            <span>Deviated</span>
                          </span>
                        )}

                        {game.repertoireMatch?.isTrained && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-win/15 px-1.5 py-0.5 text-2xs font-semibold text-win border border-win/30">
                            <CheckCircle2 className="h-3 w-3 text-win shrink-0" />
                            <span>Trained</span>
                          </span>
                        )}
                      </>
                    )}
                  </div>

                  {/* Column 4: Date */}
                  <div className="col-span-1 text-xs text-fg-2 font-mono flex items-center gap-1">
                    <span>{game.date}</span>
                  </div>

                  {/* Column 5: Action Button */}
                  <div className="col-span-2 flex items-center justify-end">
                    {isReviewed ? (
                      <button
                        type="button"
                        onClick={() => {
                          setActivePreviewGame(game);
                          setPreviewPly(0);
                        }}
                        className="flex items-center gap-1.5 rounded-xl bg-ink hover:bg-ink px-3 py-1.5 text-xs font-bold text-on-ink transition-colors active:scale-[0.98] cursor-pointer"
                        title="Review ready to view instantly"
                      >
                        <BarChart3 className="h-3.5 w-3.5 fill-canvas" />
                        <span>View Review</span>
                      </button>
                    ) : game.repertoireMatch?.status === 'mistake' || game.repertoireMatch?.status === 'deviated' ? (
                      <button
                        type="button"
                        onClick={() => {
                          setActivePreviewGame(game);
                          setPreviewPly(game.repertoireMatch?.deviationPly || 0);
                        }}
                        className="flex items-center gap-1.5 rounded-xl border border-fg/10 bg-fg/5 hover:bg-fg/10 px-3 py-1.5 text-xs font-semibold text-fg transition-colors cursor-pointer"
                      >
                        <BarChart3 className="h-3.5 w-3.5 text-ink" />
                        <span>Review Game</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setActivePreviewGame(game);
                          setPreviewPly(0);
                        }}
                        className="flex items-center gap-1.5 rounded-xl bg-ink hover:bg-ink px-3 py-1.5 text-xs font-bold text-on-ink transition-colors active:scale-[0.98] cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Review Game</span>
                      </button>
                    )}
                  </div>

                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* IMPORT GAMES FROM PGN MODAL (SCREENSHOT 4) */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {showPgnModal && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center bg-scrim backdrop-blur-md p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative w-full max-w-[540px] rounded-2xl border border-fg/10 bg-surface p-6 shadow-2xl text-fg my-8"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setShowPgnModal(false)}
                className="absolute top-5 right-5 text-fg-2 hover:text-fg transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="mb-4">
                <h2 className="text-xl font-bold text-fg tracking-tight">
                  Import games from PGN
                </h2>
                <p className="text-xs text-fg-2 mt-1 leading-snug">
                  For games played anywhere else - Chessiverse, over the board, another site. They are checked against your repertoire like your synced games.
                </p>
              </div>

              {/* PGN Textarea */}
              <div className="mb-3">
                <span className="block text-2xs font-bold text-fg-2 mb-1">
                  PGN
                </span>
                <textarea
                  value={importPgnText}
                  onChange={(e) => setImportPgnText(e.target.value)}
                  placeholder="Paste one or more games, or upload a .pgn file below..."
                  rows={5}
                  className="w-full rounded-xl border border-ink/40 bg-canvas p-3 font-mono text-xs text-fg placeholder-fg-3 outline-none focus:border-ink"
                />
              </div>

              {/* File Upload Line */}
              <div className="flex items-center justify-between text-xs text-fg-2 mb-5">
                <span>{importPgnText ? 'Game detected in box' : 'No game detected yet.'}</span>
                <label className="flex items-center gap-1.5 rounded-xl border border-fg/10 bg-fg/5 px-3 py-1.5 text-xs font-semibold text-fg hover:bg-fg/10 cursor-pointer transition-colors">
                  <span>Choose File</span>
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
                  Which side did you play?
                </span>
                <div className="grid grid-cols-3 gap-2.5">
                  {/* Option 1: White */}
                  <div
                    onClick={() => setImportSide('white')}
                    className={`rounded-xl border p-3 text-center cursor-pointer transition ${
                      importSide === 'white'
                        ? 'border-ink bg-ink/10 text-fg'
                        : 'border-fg/10 bg-fg/5 text-fg-2 hover:border-fg/20'
                    }`}
                  >
                    <div className="mx-auto mb-1 h-3.5 w-3.5 rounded-full bg-raised" />
                    <span className="block text-xs font-bold text-fg">White</span>
                    <span className="block text-2xs text-fg-2">In every game</span>
                  </div>

                  {/* Option 2: Black */}
                  <div
                    onClick={() => setImportSide('black')}
                    className={`rounded-xl border p-3 text-center cursor-pointer transition ${
                      importSide === 'black'
                        ? 'border-ink bg-ink/10 text-fg'
                        : 'border-fg/10 bg-fg/5 text-fg-2 hover:border-fg/20'
                    }`}
                  >
                    <div className="mx-auto mb-1 h-3.5 w-3.5 rounded-full border border-line-strong bg-transparent" />
                    <span className="block text-xs font-bold text-fg">Black</span>
                    <span className="block text-2xs text-fg-2">In every game</span>
                  </div>

                  {/* Option 3: By Name */}
                  <div
                    onClick={() => setImportSide('by_name')}
                    className={`rounded-xl border p-3 text-center cursor-pointer transition-colors ${
                      importSide === 'by_name'
                        ? 'border-ink bg-ink/10 text-fg'
                        : 'border-fg/10 bg-fg/5 text-fg-2 hover:border-fg/20'
                    }`}
                  >
                    <User className="mx-auto mb-1 h-3.5 w-3.5 text-fg" />
                    <span className="block text-xs font-bold text-fg">By name</span>
                    <span className="block text-2xs text-fg-2">From the players</span>
                  </div>
                </div>
              </div>

              {/* Bottom Actions */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-fg/[0.06]">
                <button
                  type="button"
                  onClick={() => setShowPgnModal(false)}
                  className="rounded-xl border border-fg/10 bg-raised px-5 py-2.5 text-xs font-semibold text-fg hover:bg-line transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleImportPgn}
                  disabled={!importPgnText.trim()}
                  className="rounded-xl bg-ink hover:bg-ink disabled:opacity-50 px-6 py-2.5 text-xs font-bold text-on-ink transition-colors active:scale-[0.98] cursor-pointer"
                >
                  Import
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* CHESS.COM STYLE FULL GAME REVIEW MODAL */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {activePreviewGame && (
          <GameReviewModal
            game={activePreviewGame}
            userColor={activePreviewGame.userColor}
            dag={dag}
            activeRepertoire={
              repertoires.find(
                (r) => r.name === activePreviewGame.repertoireMatch?.repertoireName
              ) || repertoires[0]
            }
            onClose={() => setActivePreviewGame(null)}
            onAddToTraining={onAddToTraining}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
