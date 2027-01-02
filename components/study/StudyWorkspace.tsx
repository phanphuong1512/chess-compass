'use client';

import { FlipBoardIcon } from '@/components/icons/FlipBoardIcon';
import PanelResizer from '@/components/study/PanelResizer';
import { PANEL_DEFAULTS, PANEL_SIZES_KEY, clampPanel, parsePanelSizes, type PanelSizes } from '@/lib/ui/panelSizes';
import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { useOpeningBook } from '@/components/study/useOpeningBook';
import { Chess } from 'chess.js';
import ActionToast, { type ActionToastData } from '@/components/study/ActionToast';
import { buildRepertoireSearch, parseRepertoireSearch, replayUciLine } from '@/lib/chess/repertoireUrl';
import { lineKey } from '@/lib/chess/lesson';
import { edgesForColor } from '@/lib/chess/lineMoveFeedback';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  GraduationCap,
  GitCompare,
  FileUp,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Database,
  Layers,
  Zap,
  List,
  GitBranch,
  Menu,
  X,
  Swords,
  Puzzle,
  BarChart2,
  BarChart3,
  Compass,
  Trophy,
  Award,
  Settings,
  Crown,
  Flame,
  Check,
  ChevronsLeft,
  ChevronsRight,
  Play,
  ArrowRight,
  Plus,
  LayoutGrid,
  SlidersHorizontal,
  Flame as FlameIcon,
  UserSearch,
  MessageSquare,
  Info,
  Hammer,
  PanelLeftOpen,
  Search as SearchIcon,
  Upload,
  Download,
  MoveUpRight,
} from 'lucide-react';
import { TurnIndicatorBadge } from '@/components/icons/ChessPieceIcons';
import Link from '@/components/ui/IntentLink';
import dynamic from 'next/dynamic';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import StudySidebar, { type StudyNavTab } from '@/components/study/StudySidebar';
import { useI18n } from '@/components/i18n/I18nProvider';
import { tk } from '@/lib/i18n';
import {
  isOnboardingPath,
  pathnameToStudyTab,
  studyTabToPath,
} from '@/lib/navigation/routes';

import ChessBoard from '@/components/study/ChessBoard';
import EvalBar from '@/components/study/EvalBar';
import MoveList from '@/components/study/MoveList';
import RepertoireTree from '@/components/study/RepertoireTree';
import RepertoireLinesList from '@/components/study/RepertoireLinesList';
import RepertoireGraph from '@/components/study/RepertoireGraph';
import DashboardView from '@/components/study/DashboardView';
import RepertoireDashboard from '@/components/study/RepertoireDashboard';
import RepertoireDetail from '@/components/study/RepertoireDetail';
import NewRepertoireModal from '@/components/study/NewRepertoireModal';
import ChessbookBuilderPanel from '@/components/study/ChessbookBuilderPanel';
import LiveEngineBar from '@/components/study/LiveEngineBar';
import StudyChaptersSidebar from '@/components/study/StudyChaptersSidebar';
import InlineStudyDock from '@/components/study/InlineStudyDock';
import OpponentScoutPanel from '@/components/study/OpponentScoutPanel';
import StreakCard from '@/components/study/StreakCard';
import MobileBottomNav from '@/components/study/MobileBottomNav';
import { CornerNoticeStack } from '@/components/study/CornerNotice';
import FeedbackMenu from '@/components/study/FeedbackMenu';
import FeedbackPrompt from '@/components/study/FeedbackPrompt';
import OfferDialog from '@/components/study/OfferDialog';
import RenewNotice, { captureReferral } from '@/components/study/RenewNotice';
import ReminderInvite from '@/components/study/ReminderInvite';
import UnpaidOrderNotice from '@/components/study/UnpaidOrderNotice';
import AchievementUnlocked from '@/components/study/AchievementUnlocked';
import OnboardingView from '@/components/study/OnboardingView';
import WorkspaceSkeleton from '@/components/study/WorkspaceSkeleton';
import { markOnboardingDone, syncConnectedAccounts } from '@/lib/chess/connectedAccounts';

const GamesDashboard = dynamic(() => import('@/components/study/GamesDashboard'));
const StatisticsDashboard = dynamic(() => import('@/components/study/StatisticsDashboard'));
const PuzzlesView = dynamic(() => import('@/components/study/PuzzlesView'));
const MiddlegameView = dynamic(() => import('@/components/study/MiddlegameView'));
const EndgameView = dynamic(() => import('@/components/study/EndgameView'));
const LibraryView = dynamic(() => import('@/components/study/LibraryView'));
const LeaderboardView = dynamic(() => import('@/components/study/LeaderboardView'));
const ScoutView = dynamic(() => import('@/components/study/ScoutView'));
const AchievementsView = dynamic(() => import('@/components/study/AchievementsView'));
import WorkspaceFooter from '@/components/study/WorkspaceFooter';
import DbStatusBanner from '@/components/study/DbStatusBanner';
import PricingView from '@/components/study/PricingView';
import AboutView from '@/components/study/AboutView';
import FirstLessonNotice from '@/components/study/FirstLessonNotice';
import PremiumDialog from '@/components/study/PremiumDialog';
import NoticeDialog from '@/components/study/NoticeDialog';

/** Side gutter and max width shared by page content and the footer text, so both line up. */
import { PAGE_GUTTER } from '@/components/study/pageGutter';
const SettingsView = dynamic(() => import('@/components/study/SettingsView'));
const ProfileView = dynamic(() => import('@/components/study/ProfileView'));
const LessonSession = dynamic(() => import('@/components/study/LessonSession'));
const ExplorerView = dynamic(() => import('@/components/study/ExplorerView'));
const MistakeReviewView = dynamic(() => import('@/components/study/MistakeReviewView'));
const PgnImportExportModal = dynamic(() => import('@/components/study/PgnImportExportModal'));
const BuildFromGamesModal = dynamic(() => import('@/components/study/BuildFromGamesModal'));
const SrsSettingsModal = dynamic(() => import('@/components/study/SrsSettingsModal'));

import { RepertoireDAG, STARTING_FEN, fenToNodeId, dedupeEdges } from '@/lib/chess/dag';
import { importPgnToRepertoireDAG, previewPgnImport } from '@/lib/chess/pgnParser';
import { lookupOpeningAfterMove, lookupOpeningByFen, lookupOpeningByMoveHistory } from '@/lib/chess/openings';
import { extractRepertoireLines, type RepertoireLine } from '@/lib/chess/repertoireTree';
import { openingAfterMove, pathOpening } from '@/lib/chess/openingPath';
import {
  shouldShowOnboarding,
  getOnboardingStorageKey,
  getStudyCacheOwnerKey,
} from '@/lib/chess/onboardingInsights';
import { createCard, makeCardId } from '@/lib/fsrs/scheduler';
import { useAuth } from '@/lib/auth/useAuth';
import { FREE_LIMITS } from '@/lib/billing/plans';
import { countLearnedLines, newLineAllowance, publishLearnedLines } from '@/lib/billing/learnCap';
import { notifyPremiumRequired } from '@/lib/billing/premiumEvents';
import { usePresenceHeartbeat } from './usePresenceHeartbeat';
import { AuthRequiredCard, SignInDialog } from '@/components/study/AuthGate';
import { evaluateFenWithStockfish, type PositionEngineEval } from '@/lib/chess/stockfish';
import { useStockfishLive, type FormattedPvMove } from '@/lib/chess/useStockfishLive';
import { useBoardKeyNav } from '@/lib/chess/useBoardKeyNav';
import {
  computeHeatmapSquares,
  enrichCandidates,
  DEFAULT_USER_ELO,
  USER_ELO_STORAGE_KEY,
  eloToChessbookBracket,
} from '@/lib/chess/moveInsights';
import { rankPositionMoves } from '@/lib/chess/chessbookBuilder';
import {
  BUILDER_ARROW_OPTIONS_KEY,
  computeBuilderArrows,
  computeRepertoireFocusArrows,
  DEFAULT_BUILDER_ARROW_OPTIONS,
  type BoardArrow,
  type BuilderArrowOptions,
} from '@/lib/chess/builderArrows';
import {
  canonicalOpeningFamilyName,
  findMatchingFamilyRepertoire,
} from '@/lib/chess/openingFamily';
import type { IndexedOpponentSample } from '@/lib/chess/opponentScout';
import { db } from '@/lib/db/index';
import {
  fetchRepertoiresFromD1,
  createRepertoireInD1,
  SignInRequiredError,
  deleteRepertoireFromD1,
  fetchGraphFromD1,
  recordMoveInD1,
  batchRecordMovesInD1,
  updateEdgesInD1,
  deleteEdgesFromD1,
  updateCardInD1,
  fetchDeviationsFromD1,
  markDeviationTrainedInD1,
  clearLocalStudyCache,
} from '@/lib/db/client';

import type {
  StudyTab,
  Repertoire,
  RepertoireNode,
  RepertoireEdge,
  FSRSCard,
  ReviewLog,
  DeviationReport,
  EngineScore,
  ChessColor,
  MoveAnnotation,
} from '@/types/chess';


interface TreeNodeUI {
  nodeId: string;
  san: string;
  children: TreeNodeUI[];
  edge: RepertoireEdge;
  depth: number;
}

function buildTreeFromEdges(
  edges: RepertoireEdge[],
  rootNodeId: string,
  depth: number = 0,
  visited: Set<string> = new Set()
): TreeNodeUI[] {
  if (visited.has(rootNodeId) || depth > 30) return [];
  visited.add(rootNodeId);

  const childEdges = edges.filter((e) => e.fromNodeId === rootNodeId);
  return childEdges.map((edge) => ({
    nodeId: edge.toNodeId,
    san: edge.san,
    edge,
    depth,
    children: buildTreeFromEdges(edges, edge.toNodeId, depth + 1, new Set(visited)),
  }));
}

const TAB_TITLES: Record<StudyNavTab, string> = {
  dashboard: tk('Dashboard'),
  repertoire: tk('My Repertoire'),
  games: tk('Your games'),
  scout: tk('Scout a player'),
  'blunder-review': tk('Mistake review'),
  statistics: tk('Statistics'),
  explorer: tk('Opening explorer'),
  puzzles: tk('Puzzles'),
  middlegame: tk('Middlegame'),
  endgames: tk('Endgames'),
  library: tk('Opening library'),
  leaderboard: tk('Leaderboard'),
  achievements: tk('Achievements'),
  profile: tk('My profile'),
  settings: tk('Settings'),
  pricing: tk('Premium'),
  about: tk('About'),
};

export default function StudyWorkspace() {
  const { t } = useI18n();
  // Navigation & Screen Modes via Next.js App Router URLs
  const pathname = usePathname() || '/';
  const router = useRouter();
  const studyNavTab = useMemo(() => pathnameToStudyTab(pathname), [pathname]);
  const searchKey = useSearchParams()?.toString() ?? '';
  // Pages scroll inside the workspace's own container, not the window, so Next.js does not reset
  // it on navigation: a new page, tab or screen opens at the top.
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const onboardingRoute = isOnboardingPath(pathname);

  const bookVersion = useOpeningBook();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [screenMode, setScreenMode] = useState<'dashboard' | 'repertoire'>('dashboard');
  const [viewMode, setViewMode] = useState<'board' | 'graph' | 'list'>('board');
  const [sideTab, setSideTab] = useState<'builder' | 'opponent' | 'comments' | 'info'>('builder');
  const [trainingFilterLineKeys, setTrainingFilterLineKeys] = useState<string[] | null>(null);
  const [trainingNewLineAllowance, setTrainingNewLineAllowance] = useState<number | null>(null);
  const [trainingTitle, setTrainingTitle] = useState<string | null>(null);
  // Draggable panel sizes of the repertoire screen, kept in this browser.
  const [boardChosenSize, setBoardChosenSize] = useState<number | null>(null);
  const boardAreaRef = useRef<HTMLDivElement>(null);
  const [panelSizes, setPanelSizes] = useState<PanelSizes>(PANEL_DEFAULTS);
  const panelDragStart = useRef<PanelSizes>(PANEL_DEFAULTS);
  useEffect(captureReferral, []);

  useEffect(() => {
    setPanelSizes(parsePanelSizes(localStorage.getItem(PANEL_SIZES_KEY)));
  }, []);
  const setPanel = useCallback((key: keyof PanelSizes, px: number) => {
    setPanelSizes((prev) => {
      const next = { ...prev, [key]: clampPanel(key, px) };
      try {
        localStorage.setItem(PANEL_SIZES_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);
  const resizerFor = (key: keyof PanelSizes, sign: 1 | -1) => ({
    onStart: () => {
      panelDragStart.current = panelSizes;
    },
    onResize: (travel: number) => setPanel(key, panelDragStart.current[key] + sign * travel),
    onReset: () => setPanel(key, PANEL_DEFAULTS[key]),
    onStep: (d: number) => setPanel(key, panelSizes[key] + sign * d),
  });
  /** Side chosen for one branch in the chapters panel; null = the repertoire's side. */
  const [trainingSide, setTrainingSide] = useState<'white' | 'black' | null>(null);

  // Builder workspace state
  const [chaptersOpen, setChaptersOpen] = useState(true);
  const [bottomDockOpen, setBottomDockOpen] = useState(true);
  const [heatmapEnabled, setHeatmapEnabled] = useState(false);
  const [selectedBoardSquare, setSelectedBoardSquare] = useState<string | null>(null);
  const [hoverPreviewUci, setHoverPreviewUci] = useState<string | null>(null);
  const [scoutedOpponentSample, setScoutedOpponentSample] = useState<IndexedOpponentSample | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [arrowOptions, setArrowOptions] = useState<BuilderArrowOptions>(DEFAULT_BUILDER_ARROW_OPTIONS);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(BUILDER_ARROW_OPTIONS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<BuilderArrowOptions>;
        setArrowOptions((prev) => ({
          showRepertoire: typeof parsed.showRepertoire === 'boolean' ? parsed.showRepertoire : prev.showRepertoire,
          showEngine: typeof parsed.showEngine === 'boolean' ? parsed.showEngine : prev.showEngine,
          showMostPopular: typeof parsed.showMostPopular === 'boolean' ? parsed.showMostPopular : prev.showMostPopular,
          showBestWinRate: typeof parsed.showBestWinRate === 'boolean' ? parsed.showBestWinRate : prev.showBestWinRate,
        }));
      }
    } catch {}
  }, []);

  const toggleArrowOption = useCallback((key: keyof BuilderArrowOptions) => {
    setArrowOptions((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(BUILDER_ARROW_OPTIONS_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  // Auth & New-User Onboarding
  const { user: authUser, isLoading: authLoading, loginWithGoogle } = useAuth();
  usePresenceHeartbeat(!!authUser);
  // Signed-out visitors who try to save something get a small sign-in dialog, not a redirect.
  const [signInPromptOpen, setSignInPromptOpen] = useState(false);
  const closeSignInPrompt = useCallback(() => setSignInPromptOpen(false), []);
  // Notices for work that finishes in the background (e.g. a Library course being added).
  const [actionToast, setActionToast] = useState<ActionToastData | null>(null);
  const closeActionToast = useCallback(() => setActionToast(null), []);
  const [initialLoadDone, setInitialLoadDone] = useState(false);
  const [onboardingDismissed, setOnboardingDismissed] = useState(true);
  // Signed-in only: false until the user has finished or skipped onboarding (kept on the server).
  const [accountOnboarded, setAccountOnboarded] = useState<boolean | null>(null);
  const [newRepertoireInitialMode, setNewRepertoireInitialMode] = useState<'scratch' | 'pgn'>('scratch');
  const onboardingStorageKey = getOnboardingStorageKey(authUser?.id);

  // Repertoires & Modals
  const [repertoires, setRepertoires] = useState<Repertoire[]>([]);
  const [activeRepertoireId, setActiveRepertoireId] = useState<string | null>(null);
  const [showNewRepertoireModal, setShowNewRepertoireModal] = useState(false);
  const [pgnModalState, setPgnModalState] = useState<{
    open: boolean;
    tab: 'import' | 'export';
    repertoireId?: string;
  }>({ open: false, tab: 'import' });
  const [showBuildFromGamesModal, setShowBuildFromGamesModal] = useState(false);
  const [showSrsSettingsModal, setShowSrsSettingsModal] = useState(false);

  const navigateToTab = useCallback(
    (tab: StudyNavTab) => {
      const targetPath = studyTabToPath(tab);
      setIsTraining(false);
      if (tab === 'dashboard' || (tab === 'repertoire' && !activeRepertoireId)) {
        setScreenMode('dashboard');
      }
      if (pathname !== targetPath) {
        router.push(targetPath);
      }
    },
    [activeRepertoireId, pathname, router]
  );

  const dismissOnboarding = useCallback(() => {
    setOnboardingDismissed(true);
    try {
      localStorage.setItem(onboardingStorageKey, '1');
    } catch {}
    if (authUser) {
      setAccountOnboarded(true);
      void markOnboardingDone();
    }
  }, [onboardingStorageKey, authUser]);

  const reopenOnboarding = useCallback(() => {
    setOnboardingDismissed(false);
    try {
      localStorage.removeItem(onboardingStorageKey);
    } catch {}
    router.push('/onboarding');
  }, [onboardingStorageKey, router]);

  const activeRepertoire = useMemo(() => {
    return repertoires.find((r) => r.id === activeRepertoireId) || repertoires[0] || null;
  }, [repertoires, activeRepertoireId]);

  // Chess board state
  const [currentFen, setCurrentFen] = useState(STARTING_FEN);
  const [moveHistory, setMoveHistory] = useState<RepertoireEdge[]>([]);
  const [currentMoveIndex, setCurrentMoveIndex] = useState(-1);
  const [orientation, setOrientation] = useState<'white' | 'black'>('white');
  const [engineScore, setEngineScore] = useState<EngineScore | null>(null);
  const [engineEval, setEngineEval] = useState<PositionEngineEval | null>(null);
  const [isEvaluatingFen, setIsEvaluatingFen] = useState(false);

  // Graph data & FSRS Cards
  const [allNodes, setAllNodes] = useState<RepertoireNode[]>([]);
  const [allEdges, setAllEdges] = useState<RepertoireEdge[]>([]);
  const [allCards, setAllCards] = useState<FSRSCard[]>([]);
  const [deviations, setDeviations] = useState<DeviationReport[]>([]);

  // Training state
  const [isTraining, setIsTraining] = useState(false);
  const [trainingMode, setTrainingMode] = useState<'learn' | 'review' | 'overstudy'>('learn');

  // DAG instance
  const dag = useMemo(() => new RepertoireDAG(allNodes, allEdges), [allNodes, allEdges]);

  // Tree data for sidebar
  const treeData = useMemo(() => {
    if (!activeRepertoireId) return [];
    const repEdges = allEdges.filter((e) => e.repertoireId === activeRepertoireId);
    const rootId = fenToNodeId(STARTING_FEN);
    return buildTreeFromEdges(repEdges, rootId);
  }, [allEdges, activeRepertoireId]);

  // Nodes map for training
  const nodesMap = useMemo(() => {
    const map = new Map<string, RepertoireNode>();
    for (const n of allNodes) map.set(n.id, n);
    return map;
  }, [allNodes]);

  const trainingColor = trainingSide || activeRepertoire?.color || orientation;
  const edgesMap = useMemo(() => edgesForColor(allEdges, repertoires, trainingColor), [allEdges, repertoires, trainingColor]);

  // Last move for board highlighting
  const lastMove = useMemo(() => {
    if (currentMoveIndex < 0 || currentMoveIndex >= moveHistory.length) return null;
    const edge = moveHistory[currentMoveIndex];
    return { from: edge.uci.slice(0, 2), to: edge.uci.slice(2, 4) };
  }, [currentMoveIndex, moveHistory]);

  const currentNodeId = fenToNodeId(currentFen);
  const selectedNode = dag.getNode(currentNodeId);

  // Live Stockfish 19 NNUE + Lichess cloud eval (shared across EvalBar, Board Arrows, Builder, & LiveEngineBar)
  const liveEngineActive =
    !isTraining &&
    studyNavTab === 'repertoire' && screenMode === 'repertoire' && viewMode === 'board';
  // Training and an open repertoire use the whole area; no gutters or footer there.
  const fullBleed = Boolean(isTraining && authUser) || (studyNavTab === 'repertoire' && screenMode === 'repertoire');
  const liveEngine = useStockfishLive(currentFen, liveEngineActive);

  const effectiveEngineScore =
    liveEngineActive && liveEngine.settings.enabled
      ? liveEngine.engineScore ?? engineScore
      : engineScore;

  const effectiveEngineEval =
    liveEngineActive && liveEngine.settings.enabled
      ? liveEngine.positionEval ?? engineEval
      : engineEval;

  // Bottom reply chips & builder arrow candidates
  const dockCandidateMoves = useMemo(() => {
    if (!activeRepertoire || viewMode !== 'board') return [];
    let elo = DEFAULT_USER_ELO;
    if (typeof window !== 'undefined') {
      try {
        const stored = Number(localStorage.getItem(USER_ELO_STORAGE_KEY));
        if (Number.isFinite(stored) && stored >= 400) elo = stored;
      } catch {}
    }
    const base = rankPositionMoves(
      currentFen,
      0.08,
      activeRepertoire.color,
      dag,
      activeRepertoire.id,
      null,
      eloToChessbookBracket(elo),
      effectiveEngineEval
    );
    return enrichCandidates(
      base,
      currentFen,
      elo,
      dag,
      activeRepertoire.id,
      activeRepertoire.color,
      effectiveEngineEval
    );
  }, [activeRepertoire, viewMode, currentFen, dag, effectiveEngineEval, bookVersion]);

  const sideToMove = useMemo<'white' | 'black'>(() => {
    try {
      return new Chess(currentFen).turn() === 'w' ? 'white' : 'black';
    } catch {
      return 'white';
    }
  }, [currentFen]);

  // How many repertoire lines pass through each node: the share shown on your own move arrows.
  const linesThroughNode = useMemo(() => {
    const counts = new Map<string, number>();
    if (!activeRepertoireId) return counts;
    for (const line of extractRepertoireLines(dag, activeRepertoireId)) {
      for (const id of new Set(line.nodeIds)) counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    return counts;
  }, [dag, activeRepertoireId]);

  // Dynamic suggested arrows:
  // - Engine OFF: focused repertoire moves (opening name + share of your lines on your turn; top 3 opponent replies with % on theirs).
  // - Engine ON: also overlays community database Most Popular / Highest Win% and Engine best moves.
  // The moves that led to the board position, for naming by move order (null when off the line).
  const boardPathMoves = useMemo(() => {
    if (moveHistory.length === 0 || currentMoveIndex < 0) return null;
    const out: Array<{ toFen: string; san: string }> = [];
    for (const edge of moveHistory.slice(0, currentMoveIndex + 1)) {
      const fen = nodesMap.get(edge.toNodeId)?.fen;
      if (!fen) return null;
      out.push({ toFen: fen, san: edge.san });
    }
    return fenToNodeId(out[out.length - 1].toFen) === fenToNodeId(currentFen) ? out : null;
  }, [moveHistory, currentMoveIndex, nodesMap, currentFen]);

  const boardArrows = useMemo(() => {
    const arrows: BoardArrow[] = [];
    const engineOn = liveEngineActive && liveEngine.settings.enabled;

    if (hoverPreviewUci && hoverPreviewUci.length >= 4) {
      arrows.push({
        from: hoverPreviewUci.slice(0, 2),
        to: hoverPreviewUci.slice(2, 4),
        color: '#22C55E',
      });
    }

    if (arrowOptions.showRepertoire && activeRepertoire) {
      const currentNodeEdges = allEdges.filter(
        (e) => e.fromNodeId === currentNodeId && e.repertoireId === activeRepertoireId
      );
      const repArrows = computeRepertoireFocusArrows({
        repertoireEdges: currentNodeEdges.map((e) => ({ uci: e.uci, san: e.san, lines: linesThroughNode.get(e.toNodeId) ?? 0 })),
        candidates: dockCandidateMoves,
        sideToMove,
        repertoireColor: activeRepertoire.color,
        // Only a name the line itself would take: a transposition is never announced as a new opening.
        openingNameForMove: (uci) => {
          const hit = lookupOpeningAfterMove(currentFen, uci);
          if (!hit || !boardPathMoves) return hit?.name;
          try {
            const c = new Chess(currentFen);
            const m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || undefined });
            return openingAfterMove(boardPathMoves, { toFen: c.fen(), san: m.san })?.name;
          } catch {
            return null;
          }
        },
        currentOpeningName: (boardPathMoves ? pathOpening(boardPathMoves)?.name : null) ?? lookupOpeningByFen(currentFen)?.name ?? null,
      });
      for (const rArrow of repArrows) {
        if (!arrows.some((a) => a.from === rArrow.from && a.to === rArrow.to)) {
          arrows.push(rArrow);
        }
      }
    }

    if (engineOn) {
      const builderArrows = computeBuilderArrows({
        candidates: dockCandidateMoves,
        sideToMove,
        options: arrowOptions,
      });
      for (const bArrow of builderArrows) {
        if (!arrows.some((a) => a.from === bArrow.from && a.to === bArrow.to)) {
          arrows.push(bArrow);
        }
      }
    }

    if (
      engineOn &&
      arrowOptions.showEngine &&
      liveEngine.settings.showArrows
    ) {
      for (const engArrow of liveEngine.bestMoveArrows) {
        if (!arrows.some((a) => a.from === engArrow.from && a.to === engArrow.to)) {
          arrows.push(engArrow);
        }
      }
    }
    return arrows;
  }, [
    hoverPreviewUci,
    dockCandidateMoves,
    sideToMove,
    arrowOptions,
    allEdges,
    currentNodeId,
    activeRepertoireId,
    activeRepertoire,
    currentFen,
    linesThroughNode,
    boardPathMoves,
    liveEngineActive,
    liveEngine.settings.enabled,
    liveEngine.settings.showArrows,
    liveEngine.bestMoveArrows,
  ]);

  // Reset square selection & hover preview whenever position changes
  useEffect(() => {
    setSelectedBoardSquare(null);
    setHoverPreviewUci(null);
  }, [currentFen]);

  // Live ECO Opening & Book-Move Recognition across the active board move sequence
  const boardPathFens = useMemo(() => {
    if (moveHistory.length === 0 || currentMoveIndex < 0) return [currentFen];
    const slice = moveHistory.slice(0, currentMoveIndex + 1);
    const fens: string[] = [STARTING_FEN];
    for (const edge of slice) {
      const node = nodesMap.get(edge.toNodeId);
      if (node?.fen) {
        fens.push(node.fen);
      } else {
        break;
      }
    }
    if (fens.length === 1) return [currentFen];
    if (fenToNodeId(fens[fens.length - 1]) !== fenToNodeId(currentFen)) {
      return [currentFen];
    }
    return fens;
  }, [moveHistory, currentMoveIndex, nodesMap, currentFen]);

  const liveOpening = useMemo(() => {
    const book = lookupOpeningByMoveHistory(boardPathFens);
    // Name by the line's move order, like chapters and lessons: a Slav that reaches an Orthodox
    // position is still a Slav (lib/chess/openingPath.ts).
    const named = book && boardPathMoves ? pathOpening(boardPathMoves) : null;
    return named ? { ...book!, eco: named.eco, name: named.name } : book;
  }, [boardPathFens, boardPathMoves]);

  // Engine score labels on the board (only computed when heatmapEnabled === true)
  const boardHeatmapTags = useMemo(() => {
    if (!heatmapEnabled) return null;
    return computeHeatmapSquares(
      currentFen,
      selectedBoardSquare,
      effectiveEngineEval,
      liveEngine.lines
    );
  }, [heatmapEnabled, currentFen, selectedBoardSquare, effectiveEngineEval, liveEngine.lines]);

  // Load repertoires and graph from Cloudflare D1 database (with IndexedDB fallback)
  // Keep new users' repertoire library empty until they add one from Library, Games, or PGN.
  const refreshDatabase = useCallback(async () => {
    try {
      // 1. Fetch real repertoires from Cloudflare D1
      const reps = await fetchRepertoiresFromD1();
      if (reps && reps.length > 0) {
        setActiveRepertoireId((prev) =>
          prev && reps.some((r) => r.id === prev) ? prev : reps[0].id
        );
        setRepertoires(reps);
      } else {
        setActiveRepertoireId(null);
        setRepertoires([]);
      }

      // 2. Fetch full graph (nodes, edges, FSRS cards) from Cloudflare D1
      const graph = await fetchGraphFromD1();
      setAllNodes(graph.nodes);
      setAllEdges(dedupeEdges(graph.edges));
      setAllCards(graph.cards);

      // 3. Fetch real deviations from Cloudflare D1
      const devs = await fetchDeviationsFromD1();
      setDeviations(devs);
    } catch (err) {
      console.error('Database refresh error:', err);
    } finally {
      setInitialLoadDone(true);
    }
  }, []);

  // Coordinated initial load: wait for auth session resolution and wipe local study
  // cache whenever the active account changes so previous users' data never leaks.
  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;

    const loadForAccount = async () => {
      setInitialLoadDone(false);

      let dismissed = false;
      try {
        dismissed = localStorage.getItem(onboardingStorageKey) === '1';
      } catch {
        dismissed = false;
      }
      if (!cancelled) {
        setOnboardingDismissed(dismissed);
      }

      const ownerKey = getStudyCacheOwnerKey(authUser?.id);
      let prevOwner: string | null = null;
      try {
        prevOwner = localStorage.getItem('cc_study_cache_owner');
        if (prevOwner !== ownerKey) {
          await clearLocalStudyCache();
          localStorage.setItem('cc_study_cache_owner', ownerKey);
        }
      } catch {
        // Ignore storage errors and proceed with authoritative fetch
      }

      if (authUser) {
        // Linked chess accounts live on the server: load them (and keep any added on this device
        // by the same user or as a guest just before signing in).
        const keepDevice = prevOwner === null || prevOwner === ownerKey || prevOwner === getStudyCacheOwnerKey(null);
        const synced = await syncConnectedAccounts(keepDevice);
        if (!cancelled) setAccountOnboarded(synced ? synced.onboarded : true);
      } else if (!cancelled) {
        setAccountOnboarded(null);
      }

      if (cancelled) return;
      if (authUser) {
        await refreshDatabase();
      } else {
        // A visitor has no saved study data: show the page without asking the server for it.
        setRepertoires([]);
        setActiveRepertoireId(null);
        setAllNodes([]);
        setAllEdges([]);
        setAllCards([]);
        setDeviations([]);
        setInitialLoadDone(true);
      }
    };

    void loadForAccount();
    return () => {
      cancelled = true;
    };
  }, [authLoading, authUser?.id, onboardingStorageKey, refreshDatabase]);

  // Handle board move in editor mode
  const handleMove = useCallback(
    async (move: { from: string; to: string; san: string; promotion?: string }) => {
      const repId = activeRepertoireId || (repertoires[0]?.id ?? '');
      if (!repId) return;

      try {
        const chess = new Chess(currentFen);
        const result =
          move.from && move.to
            ? chess.move({
                from: move.from as any,
                to: move.to as any,
                promotion: move.promotion,
              })
            : chess.move(move.san);
        if (!result) return;

        const newFen = chess.fen();

        // 1. Update DAG in memory
        const { node, edge, isTransposition } = dag.addMove(currentFen, result.san, repId);

        // 2. Persist node and edge to Dexie IndexedDB
        await db.nodes.put(node);
        if (!edge.id) {
          const { id: _unused, ...edgeToSave } = edge;
          const edgeId = await db.edges.put(edgeToSave);
          edge.id = edgeId as number;
        }

        // 3. Persist to Cloudflare D1 server database in background
        recordMoveInD1({
          fromFen: currentFen,
          toFen: newFen,
          san: result.san,
          uci: edge.uci,
          repertoireId: repId,
        });

        // 4. Create FSRS/SRS card if new node for this repertoire
        const targetNodeId = fenToNodeId(newFen);
        const cardId = makeCardId(targetNodeId, repId);
        const existingCard = allCards.find((c) => c.id === cardId || (c.nodeId === targetNodeId && c.repertoireId === repId));
        if (!existingCard) {
          const newCard = createCard(targetNodeId, repId);
          await db.cards.put(newCard);
          updateCardInD1(newCard);
          setAllCards((prev) => [...prev, newCard]);
        }

        // 5. Update UI state
        setCurrentFen(newFen);
        setAllNodes((prev) => (isTransposition ? prev : [...prev, node]));
        setAllEdges((prev) => {
          const exists = prev.some(
            (e) => e.fromNodeId === edge.fromNodeId && e.san === edge.san && e.repertoireId === repId
          );
          return exists ? prev : [...prev, edge];
        });

        const newHistory = [...moveHistory.slice(0, currentMoveIndex + 1), edge];
        setMoveHistory(newHistory);
        setCurrentMoveIndex(newHistory.length - 1);
      } catch (err) {
        console.error('Invalid move in editor:', err);
      }
    },
    [currentFen, activeRepertoireId, repertoires, dag, moveHistory, currentMoveIndex, allCards]
  );

  // Reactive fallback engine evaluation when live SF 19 NNUE stream is paused or off-screen
  useEffect(() => {
    if (isTraining || (liveEngineActive && liveEngine.settings.enabled)) return;
    let cancelled = false;
    setIsEvaluatingFen(true);

    evaluateFenWithStockfish(currentFen)
      .then((res) => {
        if (cancelled) return;
        setEngineEval(res);
        if (res.mate !== null && res.mate !== undefined && res.mate !== 0) {
          setEngineScore({ type: 'mate', value: res.mate });
        } else {
          setEngineScore({ type: 'cp', value: res.scoreCp });
        }
      })
      .catch(() => {
        // No engine answered: show no score rather than a made-up 0.00.
        if (!cancelled) {
          setEngineEval(null);
          setEngineScore(null);
        }
      })
      .finally(() => {
        if (!cancelled) setIsEvaluatingFen(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currentFen, isTraining, liveEngineActive, liveEngine.settings.enabled]);

  // Move history navigation
  const navigateToMove = useCallback(
    (index: number) => {
      if (index < 0) {
        setCurrentFen(STARTING_FEN);
        setCurrentMoveIndex(-1);
        return;
      }
      if (index >= moveHistory.length) return;

      const chess = new Chess();
      for (let i = 0; i <= index; i++) {
        try {
          chess.move(moveHistory[i].san);
        } catch {
          break;
        }
      }
      setCurrentFen(chess.fen());
      setCurrentMoveIndex(index);
    },
    [moveHistory]
  );

  const navigateFirst = useCallback(() => navigateToMove(-1), [navigateToMove]);
  const navigatePrev = useCallback(
    () => navigateToMove(currentMoveIndex - 1),
    [navigateToMove, currentMoveIndex]
  );
  const navigateNext = useCallback(
    () => navigateToMove(currentMoveIndex + 1),
    [navigateToMove, currentMoveIndex]
  );
  const navigateLast = useCallback(
    () => navigateToMove(moveHistory.length - 1),
    [navigateToMove, moveHistory.length]
  );

  // Select node from sidebar tree
  const handleSelectNode = useCallback(
    (nodeId: string) => {
      const node = dag.getNode(nodeId);
      if (!node) return;

      setCurrentFen(node.fen);

      // Reconstruct line from root to this node
      const rootId = fenToNodeId(STARTING_FEN);
      const repEdges = allEdges.filter((e) => e.repertoireId === activeRepertoireId);

      const findPath = (current: string, path: RepertoireEdge[]): RepertoireEdge[] | null => {
        if (current === nodeId) return path;
        const outgoing = repEdges.filter((e) => e.fromNodeId === current);
        for (const edge of outgoing) {
          const res = findPath(edge.toNodeId, [...path, edge]);
          if (res) return res;
        }
        return null;
      };

      const path = findPath(rootId, []);
      if (path) {
        setMoveHistory(path);
        setCurrentMoveIndex(path.length - 1);
      }
    },
    [dag, allEdges, activeRepertoireId]
  );

  // Every root-to-leaf line of the active repertoire
  const repertoireLines = useMemo(() => {
    if (!activeRepertoireId) return [];
    return extractRepertoireLines(dag, activeRepertoireId);
  }, [dag, activeRepertoireId]);

  const handleSelectLine = useCallback(
    (line: RepertoireLine) => {
      const edges: RepertoireEdge[] = [];
      for (const m of line.moves) {
        const edge = allEdges.find(
          (e) => e.san === m.san && e.fromNodeId === fenToNodeId(m.fromFen)
        );
        if (edge) {
          edges.push(edge);
        } else {
          edges.push({
            fromNodeId: fenToNodeId(m.fromFen),
            toNodeId: fenToNodeId(m.toFen),
            san: m.san,
            uci: m.uci,
            repertoireId: activeRepertoireId || '',
            sortOrder: 0,
          });
        }
      }
      setMoveHistory(edges);
      setCurrentMoveIndex(edges.length - 1);
      if (line.moves.length > 0) {
        setCurrentFen(line.moves[line.moves.length - 1].toFen);
      }
    },
    [allEdges, activeRepertoireId]
  );

  const handleTrainLine = useCallback((line: RepertoireLine) => {
    setTrainingFilterLineKeys([lineKey(line)]);
    setIsTraining(true);
  }, []);

  // Create repertoire handler with full PGN import + same-family chapter merge support
  const handleCreateNewRepertoire = useCallback(
    async (repData: {
      name: string;
      color: ChessColor;
      firstMove?: string;
      coverStyle?: string;
      pgnText?: string;
    }) => {
      if (!authUser) {
        setSignInPromptOpen(true);
        return;
      }
      try {
        const existing = findMatchingFamilyRepertoire(repertoires, repData.name, repData.color);
        const hasMoves = Boolean((repData.pgnText && repData.pgnText.trim()) || repData.firstMove);

        let targetRep: Repertoire;
        if (existing && hasMoves) {
          targetRep = existing;
        } else {
          targetRep = {
            id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            name: repData.name,
            color: repData.color,
            createdAt: Date.now(),
            updatedAt: Date.now(),
            description: `Custom ${repData.color} repertoire`,
          };
          await createRepertoireInD1(targetRep);
        }

        // If PGN text is provided, parse and import all moves into the target repertoire!
        let nextBoardFen = STARTING_FEN;
        let nextHistory: RepertoireEdge[] = [];

        const existingRepEdges = existing
          ? allEdges.filter((e) => e.repertoireId === targetRep.id)
          : [];
        const seenEdgeKeys = new Set(
          existingRepEdges.map((e) => `${e.fromNodeId}:${e.san}:${e.toNodeId}`)
        );
        const existingCardIds = new Set(
          allCards
            .filter((c) => !c.repertoireId || c.repertoireId === targetRep.id)
            .map((c) => c.id)
        );

        if (repData.pgnText && repData.pgnText.trim()) {
          const tempDag = new RepertoireDAG(allNodes, existingRepEdges);
          const { nodes, edges } = await importPgnToRepertoireDAG(repData.pgnText, targetRep.id, tempDag);

          const rootNodeId = fenToNodeId(STARTING_FEN);
          if (!nodes.some((n) => n.id === rootNodeId)) {
            await db.nodes.put({ id: rootNodeId, fen: STARTING_FEN, comments: '', annotations: [] });
          }
          for (const n of nodes) {
            await db.nodes.put(n);
          }

          const movesToSave: Array<{
            fromFen: string;
            toFen: string;
            san: string;
            uci: string;
            sortOrder: number;
            annotation?: MoveAnnotation;
          }> = [];

          for (let idx = 0; idx < edges.length; idx++) {
            const e = edges[idx];
            const eKey = `${e.fromNodeId}:${e.san}:${e.toNodeId}`;
            if (seenEdgeKeys.has(eKey)) continue;
            seenEdgeKeys.add(eKey);

            await db.edges.put(e);
            const cardId = makeCardId(e.toNodeId, targetRep.id);
            if (!existingCardIds.has(cardId)) {
              existingCardIds.add(cardId);
              await db.cards.put(createCard(e.toNodeId, targetRep.id));
            }

            const nodeBefore = tempDag.getNode(e.fromNodeId);
            const nodeAfter = tempDag.getNode(e.toNodeId);
            if (nodeBefore && nodeAfter) {
              movesToSave.push({
                fromFen: nodeBefore.fen,
                toFen: nodeAfter.fen,
                san: e.san,
                uci: e.uci,
                sortOrder: e.sortOrder ?? existingRepEdges.length + idx,
                annotation: e.annotation,
              });
            }
          }

          if (movesToSave.length > 0) {
            await batchRecordMovesInD1(movesToSave, targetRep.id);
          }
        } else if (repData.firstMove) {
          const tempDag = new RepertoireDAG(allNodes, existingRepEdges);
          const { node, edge } = tempDag.addMove(STARTING_FEN, repData.firstMove, targetRep.id);
          const eKey = `${edge.fromNodeId}:${edge.san}:${edge.toNodeId}`;
          const rootNode = tempDag.getNode(fenToNodeId(STARTING_FEN));
          if (rootNode) await db.nodes.put(rootNode);
          await db.nodes.put(node);

          if (!seenEdgeKeys.has(eKey)) {
            await db.edges.put(edge);
            const cardId = makeCardId(edge.toNodeId, targetRep.id);
            if (!existingCardIds.has(cardId)) {
              await db.cards.put(createCard(edge.toNodeId, targetRep.id));
            }
            await recordMoveInD1({
              fromFen: STARTING_FEN,
              toFen: node.fen,
              san: edge.san,
              uci: edge.uci,
              repertoireId: targetRep.id,
              sortOrder: existingRepEdges.length,
            });
          }

          nextBoardFen = node.fen;
          nextHistory = [edge];
        }

        await refreshDatabase();
        setActiveRepertoireId(targetRep.id);
        setOrientation(repData.color);
        setCurrentFen(nextBoardFen);
        setMoveHistory(nextHistory);
        setCurrentMoveIndex(nextHistory.length - 1);
        navigateToTab('repertoire');
        setScreenMode('repertoire');
        setViewMode('board');
      } catch (err) {
        if (err instanceof SignInRequiredError) {
          setSignInPromptOpen(true);
          return;
        }
        console.error('Failed to create repertoire:', err);
      }
    },
    [authUser, repertoires, allNodes, allEdges, allCards, refreshDatabase, navigateToTab]
  );

  // Merge PGN into an existing repertoire (Chessbook Import & Merge flow)
  const handleImportPgnIntoRepertoire = useCallback(
    async (pgnText: string, targetRepId: string) => {
      const existingRepEdges = allEdges.filter((e) => e.repertoireId === targetRepId);
      const existingEdgeKeys = new Set(
        existingRepEdges.map((e) => `${e.fromNodeId}:${e.san}:${e.toNodeId}`)
      );
      const existingCardTargets = new Set(
        allCards
          .filter((c) => !c.repertoireId || c.repertoireId === targetRepId)
          .map((c) => c.nodeId)
      );

      const tempDag = new RepertoireDAG(allNodes, existingRepEdges);
      const { nodes, edges } = await importPgnToRepertoireDAG(pgnText, targetRepId, tempDag);

      for (const n of nodes) {
        await db.nodes.put(n);
      }

      const movesToSave: Array<{
        fromFen: string;
        toFen: string;
        san: string;
        uci: string;
        sortOrder: number;
        annotation?: MoveAnnotation;
      }> = [];

      for (let idx = 0; idx < edges.length; idx++) {
        const e = edges[idx];
        const edgeKey = `${e.fromNodeId}:${e.san}:${e.toNodeId}`;
        if (existingEdgeKeys.has(edgeKey)) continue;
        existingEdgeKeys.add(edgeKey);

        await db.edges.put(e);
        if (!existingCardTargets.has(e.toNodeId)) {
          existingCardTargets.add(e.toNodeId);
          await db.cards.put(createCard(e.toNodeId, targetRepId));
        }

        const nb = tempDag.getNode(e.fromNodeId);
        const na = tempDag.getNode(e.toNodeId);
        if (nb && na) {
          movesToSave.push({
            fromFen: nb.fen,
            toFen: na.fen,
            san: e.san,
            uci: e.uci,
            sortOrder: e.sortOrder ?? idx,
            annotation: e.annotation,
          });
        }
      }

      if (movesToSave.length > 0) {
        await batchRecordMovesInD1(movesToSave, targetRepId);
      }
      await refreshDatabase();

      const preview = previewPgnImport(pgnText);
      return {
        addedMoves: movesToSave.length,
        detectedOpenings: preview.detectedOpenings.map((o) => `${o.eco} ${o.name}`),
      };
    },
    [allNodes, allEdges, allCards, refreshDatabase]
  );

  // Add course from library (auto-merges variations of the same opening family as chapters!)
  const handleAddLibraryCourse = useCallback(
    async (course: any) => {
      if (!authUser) {
        setSignInPromptOpen(true);
        return false;
      }
      try {
        const existing = findMatchingFamilyRepertoire(repertoires, course.title, course.color);
        let targetRep: Repertoire;

        if (existing) {
          targetRep = existing;
        } else {
          targetRep = {
            id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            name: canonicalOpeningFamilyName(course.title),
            color: course.color,
            createdAt: Date.now(),
            updatedAt: Date.now(),
            description: course.description,
          };
          await createRepertoireInD1(targetRep);
        }

        const existingRepEdges = existing
          ? allEdges.filter((e) => e.repertoireId === targetRep.id)
          : [];
        const seenEdgeKeys = new Set(
          existingRepEdges.map((e) => `${e.fromNodeId}:${e.san}:${e.toNodeId}`)
        );
        const existingCardIds = new Set(
          allCards
            .filter((c) => !c.repertoireId || c.repertoireId === targetRep.id)
            .map((c) => c.id)
        );

        if (course.pgn && typeof course.pgn === 'string' && course.pgn.trim()) {
          const tempDag = new RepertoireDAG(allNodes, existingRepEdges);
          const { nodes, edges } = await importPgnToRepertoireDAG(course.pgn, targetRep.id, tempDag);
          if (nodes.length > 0) await db.nodes.bulkPut(nodes);
          const newEdges: typeof edges = [];
          const newCards: ReturnType<typeof createCard>[] = [];
          const movesToSave: Array<{
            fromFen: string;
            toFen: string;
            san: string;
            uci: string;
            sortOrder: number;
            annotation?: MoveAnnotation;
          }> = [];
          for (let idx = 0; idx < edges.length; idx++) {
            const e = edges[idx];
            const eKey = `${e.fromNodeId}:${e.san}:${e.toNodeId}`;
            if (seenEdgeKeys.has(eKey)) continue;
            seenEdgeKeys.add(eKey);

            newEdges.push(e);
            const cardId = makeCardId(e.toNodeId, targetRep.id);
            if (!existingCardIds.has(cardId)) {
              existingCardIds.add(cardId);
              newCards.push(createCard(e.toNodeId, targetRep.id));
            }
            const nb = tempDag.getNode(e.fromNodeId);
            const na = tempDag.getNode(e.toNodeId);
            if (nb && na) {
              movesToSave.push({
                fromFen: nb.fen,
                toFen: na.fen,
                san: e.san,
                uci: e.uci,
                sortOrder: e.sortOrder ?? existingRepEdges.length + idx,
                annotation: e.annotation,
              });
            }
          }
          if (newEdges.length > 0) await db.edges.bulkPut(newEdges);
          if (newCards.length > 0) await db.cards.bulkPut(newCards);
          if (movesToSave.length > 0) {
            await batchRecordMovesInD1(movesToSave, targetRep.id);
          }
        } else {
          const currentChess = new Chess();
          for (const m of course.firstMoves || []) {
            const fromFen = currentChess.fen();
            const san = typeof m === 'string' ? m : m.san;
            const moveRes = currentChess.move(san);
            if (moveRes) {
              const toFen = currentChess.fen();
              await recordMoveInD1({
                fromFen,
                toFen,
                san: moveRes.san,
                uci: moveRes.from + moveRes.to,
                repertoireId: targetRep.id,
              });
            }
          }
        }

        await refreshDatabase();
        const open = () => {
          setActiveRepertoireId(targetRep.id);
          setOrientation(course.color);
          setCurrentFen(STARTING_FEN);
          setMoveHistory([]);
          setCurrentMoveIndex(-1);
          setIsTraining(false);
          setScreenMode('repertoire');
          setViewMode('board');
          if (window.location.pathname !== '/repertoire') router.push('/repertoire');
        };
        // Only a user still waiting on the Library is taken to the result; anyone who moved on
        // gets a notice instead of being pulled away from what they are doing now.
        if (window.location.pathname === '/library') open();
        else
          setActionToast({
            tone: 'success',
            message: t('{name} was added to your repertoires.', { name: course.title }),
            actionLabel: t('Open repertoire'),
            onAction: open,
          });
      } catch (err) {
        if (err instanceof SignInRequiredError) {
          setSignInPromptOpen(true);
          return false;
        }
        console.error('Add library course error:', err);
        setActionToast({ tone: 'error', message: t('{name} could not be added. Try again.', { name: course.title }) });
        return false;
      }
    },
    [authUser, repertoires, allNodes, allEdges, allCards, refreshDatabase, router, t]
  );

  // Merge duplicate same-family repertoires into chapters of a single root repertoire
  const handleMergeRepertoires = useCallback(
    async (targetId: string, sourceIds: string[]) => {
      if (sourceIds.length === 0) return;
      try {
        const nodesById = new Map(allNodes.map((n) => [n.id, n]));
        const targetEdges = allEdges.filter((e) => e.repertoireId === targetId);
        const seenKeys = new Set(
          targetEdges.map((e) => `${e.fromNodeId}:${e.san}:${e.toNodeId}`)
        );
        const existingCardIds = new Set(
          allCards
            .filter((c) => !c.repertoireId || c.repertoireId === targetId)
            .map((c) => c.id)
        );

        const movesToSave: Array<{
          fromFen: string;
          toFen: string;
          san: string;
          uci: string;
          sortOrder: number;
          annotation?: MoveAnnotation;
        }> = [];
        const localEdges: RepertoireEdge[] = [];
        const localCards: FSRSCard[] = [];
        let nextSort = targetEdges.length;

        const sourceEdges = allEdges.filter((e) => sourceIds.includes(e.repertoireId));
        for (const e of sourceEdges) {
          const key = `${e.fromNodeId}:${e.san}:${e.toNodeId}`;
          if (seenKeys.has(key)) continue;
          seenKeys.add(key);

          const mergedEdge: RepertoireEdge = {
            ...e,
            repertoireId: targetId,
            sortOrder: nextSort++,
          };
          localEdges.push(mergedEdge);

          const cardId = makeCardId(e.toNodeId, targetId);
          if (!existingCardIds.has(cardId)) {
            existingCardIds.add(cardId);
            localCards.push(createCard(e.toNodeId, targetId));
          }

          const nb = nodesById.get(e.fromNodeId);
          const na = nodesById.get(e.toNodeId);
          if (nb && na) {
            movesToSave.push({
              fromFen: nb.fen,
              toFen: na.fen,
              san: e.san,
              uci: e.uci,
              sortOrder: mergedEdge.sortOrder,
              annotation: e.annotation,
            });
          }
        }

        // The sources are deleted below, so stop here unless the server holds their moves.
        // Signed out, the device copy is the only one.
        const saved = await batchRecordMovesInD1(movesToSave, targetId);
        if (!saved && authUser) throw new Error('Merged moves were not saved');
        await db.edges.bulkPut(localEdges);
        await db.cards.bulkPut(localCards);

        for (const sourceId of sourceIds) {
          await deleteRepertoireFromD1(sourceId);
          await db.cards.filter((c) => c.repertoireId === sourceId).delete();
        }

        if (activeRepertoireId && sourceIds.includes(activeRepertoireId)) {
          setActiveRepertoireId(targetId);
        }
        await refreshDatabase();
      } catch (err) {
        console.error('Failed to merge repertoires:', err);
        setActionToast({ tone: 'error', message: t('Could not finish merging. No moves were lost; try again.') });
        await refreshDatabase();
      }
    },
    [allNodes, allEdges, allCards, activeRepertoireId, authUser, refreshDatabase, t]
  );

  const handleDeleteRepertoire = useCallback(
    async (repId: string) => {
      const target = repertoires.find((r) => r.id === repId);
      try {
        await deleteRepertoireFromD1(repId);
        await db.cards.filter((c) => c.repertoireId === repId).delete();
        await db.edges.where('repertoireId').equals(repId).delete();
        await db.repertoires.delete(repId);
        if (activeRepertoireId === repId) {
          setActiveRepertoireId(null);
          setScreenMode('dashboard');
          setViewMode('board');
        }
        await refreshDatabase();
        if (target) {
          setActionToast({ tone: 'success', message: t('Deleted "{name}"', { name: target.name }) });
        }
      } catch (err) {
        console.error('Failed to delete repertoire:', err);
        setActionToast({ tone: 'error', message: t('Could not delete repertoire.') });
      }
    },
    [repertoires, activeRepertoireId, refreshDatabase, t]
  );

  // Chapter selection from RepertoireDetail
  const handleSelectChapter = useCallback(
    (chapter: any) => {
      const moves: string[] = Array.isArray(chapter)
        ? chapter
        : chapter?.moves || chapter?.initialMoves || [];

      if (moves.length > 0) {
        const chess = new Chess();
        const edges: RepertoireEdge[] = [];
        for (let i = 0; i < moves.length; i++) {
          const san = moves[i];
          try {
            const fromFen = chess.fen();
            const moveRes = chess.move(san);
            if (moveRes) {
              edges.push({
                fromNodeId: fenToNodeId(fromFen),
                toNodeId: fenToNodeId(chess.fen()),
                san,
                uci: moveRes.from + moveRes.to,
                repertoireId: activeRepertoireId || '',
                sortOrder: i,
              });
            }
          } catch {
            break;
          }
        }
        setCurrentFen(chess.fen());
        setMoveHistory(edges);
        setCurrentMoveIndex(edges.length - 1);
        setViewMode('board');
      }
    },
    [activeRepertoireId]
  );

  // Training handlers
  useEffect(() => {
    scrollAreaRef.current?.scrollTo({ top: 0 });
  }, [pathname, searchKey, screenMode, isTraining]);

  // Free plan: lines may be learned up to the cap; review and practice are never capped.
  const lineLimit = authUser?.limited ? FREE_LIMITS.lines : null;
  const learnedLinesNow = useCallback(
    () => countLearnedLines(repertoires, allEdges, allCards, fenToNodeId(STARTING_FEN)),
    [repertoires, allEdges, allCards]
  );

  // Publish the count for the sidebar and Settings, a moment after the graph settles.
  useEffect(() => {
    if (!authUser || !initialLoadDone) {
      publishLearnedLines(null);
      return;
    }
    const timer = setTimeout(() => publishLearnedLines(learnedLinesNow()), 600);
    return () => clearTimeout(timer);
  }, [authUser, initialLoadDone, learnedLinesNow]);

  const handleStartTrainingWithMode = useCallback(
    (mode: 'review' | 'learn' | 'overstudy', filterLineKeys?: string[], title?: string, side?: 'white' | 'black') => {
      let allowance: number | null = null;
      if (mode === 'learn' && lineLimit !== null) {
        const { learned } = learnedLinesNow();
        allowance = newLineAllowance(lineLimit, learned);
        if (allowance <= 0) {
          notifyPremiumRequired({ limit: 'lines', max: lineLimit, used: learned });
          return;
        }
      }
      setTrainingNewLineAllowance(allowance);
      setTrainingMode(mode);
      setTrainingSide(side ?? null);
      setTrainingTitle(title ?? null);
      setTrainingFilterLineKeys(filterLineKeys && filterLineKeys.length > 0 ? filterLineKeys : null);
      setIsTraining(true);
    },
    [lineLimit, learnedLinesNow]
  );

  // Cards of the active repertoire; the lesson picks its lines (chapter / variation) itself.
  const repertoireCards = useMemo(() => {
    let cards = allCards;
    if (activeRepertoireId) {
      const repEdges = allEdges.filter((e) => e.repertoireId === activeRepertoireId);
      const repNodeIds = new Set(repEdges.map((e) => e.toNodeId));
      repNodeIds.add(fenToNodeId(STARTING_FEN));
      cards = cards.filter(
        (c) =>
          repNodeIds.has(c.nodeId) &&
          (!c.repertoireId || c.repertoireId === activeRepertoireId)
      );
    }
    return cards;
  }, [allCards, activeRepertoireId, allEdges]);

  // Three positions: enough for a line, so someone placing their first moves by hand is left alone.
  const boardLessonDue =
    !!authUser && !isTraining && studyNavTab === 'repertoire' && screenMode === 'repertoire' && viewMode === 'board' && repertoireCards.length >= 3 && allCards.every((c) => c.reps === 0);

  const handleUpdateCard = useCallback(async (card: FSRSCard, log?: ReviewLog) => {
    setAllCards((prev) => {
      const idx = prev.findIndex((c) => c.id === card.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = card;
        return next;
      }
      return [...prev, card];
    });
    await updateCardInD1(card, log);
  }, []);

  // Explorer move selection
  const handleExplorerMove = useCallback(
    (san: string) => {
      handleMove({ from: '', to: '', san });
    },
    [handleMove]
  );

  // Play a 1-or-multi-move sequence when clicking a move in SF 19 NNUE PV lines
  const handlePlayPvSequence = useCallback(
    async (pvMoves: FormattedPvMove[]) => {
      if (!pvMoves || pvMoves.length === 0) return;
      if (pvMoves.length === 1) {
        const m = pvMoves[0];
        await handleMove({
          from: m.lastMove.from,
          to: m.lastMove.to,
          san: m.san,
          promotion: m.uci.length > 4 ? m.uci[4] : undefined,
        });
        return;
      }

      const repId = activeRepertoireId || (repertoires[0]?.id ?? '');
      const addedEdges: RepertoireEdge[] = [];
      for (const m of pvMoves) {
        if (repId) {
          try {
            const { node, edge, isTransposition } = dag.addMove(m.fromFen, m.san, repId);
            await db.nodes.put(node);
            if (!isTransposition) setAllNodes((prev) => [...prev, node]);
            await db.edges.put(edge);
            setAllEdges((prev) =>
              prev.some((e) => e.fromNodeId === edge.fromNodeId && e.san === edge.san && e.repertoireId === repId)
                ? prev
                : [...prev, edge]
            );
            addedEdges.push(edge);
          } catch {}
        } else {
          addedEdges.push({
            fromNodeId: fenToNodeId(m.fromFen),
            toNodeId: fenToNodeId(m.fen),
            san: m.san,
            uci: m.uci,
            repertoireId: '',
            sortOrder: 0,
          });
        }
      }

      if (repId) {
        batchRecordMovesInD1(
          pvMoves.map((m, idx) => ({
            fromFen: m.fromFen,
            toFen: m.fen,
            san: m.san,
            uci: m.uci,
            sortOrder: idx,
          })),
          repId
        );
      }

      const last = pvMoves[pvMoves.length - 1];
      setCurrentFen(last.fen);
      const nextHistory = [...moveHistory.slice(0, currentMoveIndex + 1), ...addedEdges];
      setMoveHistory(nextHistory);
      setCurrentMoveIndex(nextHistory.length - 1);
    },
    [handleMove, activeRepertoireId, repertoires, dag, moveHistory, currentMoveIndex]
  );

  // Chessbook Builder callbacks: Jump to Gap, Delete branch, Promote variation, Annotate, Auto-fill
  const handleJumpToPath = useCallback(
    (
      path: Array<{ fromFen: string; toFen: string; san: string; uci: string }>,
      targetFen: string
    ) => {
      const repId = activeRepertoireId || '';
      const historyEdges: RepertoireEdge[] = path.map((step, i) => {
        const fromId = fenToNodeId(step.fromFen);
        const toId = fenToNodeId(step.toFen);
        const existing = allEdges.find(
          (e) => e.fromNodeId === fromId && e.toNodeId === toId && e.san === step.san && e.repertoireId === repId
        );
        return (
          existing ?? {
            fromNodeId: fromId,
            toNodeId: toId,
            san: step.san,
            uci: step.uci,
            repertoireId: repId,
            sortOrder: i,
          }
        );
      });
      setMoveHistory(historyEdges);
      setCurrentMoveIndex(historyEdges.length - 1);
      setCurrentFen(targetFen);
    },
    [activeRepertoireId, allEdges]
  );

  const handleDeleteMove = useCallback(
    async (edge: RepertoireEdge) => {
      if (!activeRepertoireId) return;
      const removedEdges = dag.removeEdge(edge.fromNodeId, edge.toNodeId, edge.san, activeRepertoireId);
      if (removedEdges.length === 0) return;

      await deleteEdgesFromD1(removedEdges, activeRepertoireId);
      setAllEdges((prev) =>
        prev.filter(
          (e) =>
            !removedEdges.some(
              (rem) =>
                rem.fromNodeId === e.fromNodeId &&
                rem.toNodeId === e.toNodeId &&
                rem.san === e.san &&
                e.repertoireId === e.repertoireId
            )
        )
      );

      // Navigate back cleanly if deleted edge was in active moveHistory
      const delIdx = moveHistory.findIndex(
        (m) => m.fromNodeId === edge.fromNodeId && m.san === edge.san
      );
      if (delIdx >= 0) {
        const parentNode = dag.getNode(edge.fromNodeId);
        setMoveHistory(moveHistory.slice(0, delIdx));
        setCurrentMoveIndex(delIdx - 1);
        setCurrentFen(parentNode?.fen || STARTING_FEN);
      }
    },
    [activeRepertoireId, dag, moveHistory]
  );

  const handlePromoteMove = useCallback(
    async (edge: RepertoireEdge) => {
      if (!activeRepertoireId) return;
      const updatedSiblings = dag.promoteVariation(edge.fromNodeId, edge.san, activeRepertoireId);
      if (updatedSiblings.length === 0) return;

      setAllEdges((prev) =>
        prev.map((e) => {
          const match = updatedSiblings.find(
            (u) => u.fromNodeId === e.fromNodeId && u.san === e.san && u.repertoireId === e.repertoireId
          );
          return match ? { ...e, sortOrder: match.sortOrder } : e;
        })
      );

      await updateEdgesInD1(
        updatedSiblings.map((u) => ({
          fromNodeId: u.fromNodeId,
          toNodeId: u.toNodeId,
          san: u.san,
          repertoireId: activeRepertoireId,
          sortOrder: u.sortOrder,
        }))
      );
    },
    [activeRepertoireId, dag]
  );

  const handleAnnotateMove = useCallback(
    async (edge: RepertoireEdge, annotation: MoveAnnotation) => {
      if (!activeRepertoireId) return;
      dag.updateEdgeAnnotation(edge.fromNodeId, edge.san, activeRepertoireId, annotation);

      setAllEdges((prev) =>
        prev.map((e) =>
          e.fromNodeId === edge.fromNodeId && e.san === edge.san && e.repertoireId === activeRepertoireId
            ? { ...e, annotation }
            : e
        )
      );
      setMoveHistory((prev) =>
        prev.map((m) =>
          m.fromNodeId === edge.fromNodeId && m.san === edge.san
            ? { ...m, annotation }
            : m
        )
      );

      await updateEdgesInD1([
        {
          fromNodeId: edge.fromNodeId,
          toNodeId: edge.toNodeId,
          san: edge.san,
          repertoireId: activeRepertoireId,
          annotation,
        },
      ]);
    },
    [activeRepertoireId, dag]
  );

  const handleBatchAddMoves = useCallback(
    async (
      moves: Array<{ fromFen: string; toFen: string; san: string; uci: string }>,
      targetRepertoireId?: string
    ) => {
      if (!authUser) {
        setSignInPromptOpen(true);
        return;
      }
      const repertoireId = targetRepertoireId ?? activeRepertoireId;
      if (!repertoireId || moves.length === 0) return;
      const newNodes: RepertoireNode[] = [];
      const newEdges: RepertoireEdge[] = [];
      const newCards: FSRSCard[] = [];

      for (const m of moves) {
        try {
          const { node, edge, isTransposition } = dag.addMove(m.fromFen, m.san, repertoireId);
          await db.nodes.put(node);
          if (!isTransposition) newNodes.push(node);
          await db.edges.put(edge);
          newEdges.push(edge);
          const card = createCard(edge.toNodeId, repertoireId);
          if (!allCards.some((c) => c.id === card.id)) {
            await db.cards.put(card);
            newCards.push(card);
          }
        } catch {}
      }

      if (newNodes.length > 0) setAllNodes((prev) => [...prev, ...newNodes]);
      if (newEdges.length > 0) {
        setAllEdges((prev) => {
          const merged = [...prev];
          for (const ne of newEdges) {
            if (!merged.some((e) => e.fromNodeId === ne.fromNodeId && e.san === ne.san && e.repertoireId === ne.repertoireId)) {
              merged.push(ne);
            }
          }
          return merged;
        });
      }
      if (newCards.length > 0) setAllCards((prev) => [...prev, ...newCards]);

      await batchRecordMovesInD1(
        moves.map((m, idx) => ({ ...m, sortOrder: idx })),
        repertoireId
      );
    },
    [authUser, activeRepertoireId, dag, allCards]
  );

  // Add deviation to training
  const handleAddDeviationToTraining = useCallback(async (nodeIdOrDev: any) => {
    if (!authUser) {
      setSignInPromptOpen(true);
      return;
    }
    const targetNodeId = typeof nodeIdOrDev === 'string' ? nodeIdOrDev : fenToNodeId(nodeIdOrDev.positionFen);
    const repId = (typeof nodeIdOrDev !== 'string' && nodeIdOrDev.repertoireId) || activeRepertoireId || undefined;
    const card = createCard(targetNodeId, repId);
    card.dueDate = Date.now();
    await updateCardInD1(card);
    setAllCards((prev) => {
      const idx = prev.findIndex((c) => c.id === card.id);
      return idx >= 0 ? prev.map((c, i) => (i === idx ? card : c)) : [...prev, card];
    });

    if (typeof nodeIdOrDev !== 'string' && nodeIdOrDev.id) {
      await markDeviationTrainedInD1(nodeIdOrDev.id);
      setDeviations((prev) =>
        prev.map((d) => (d.id === nodeIdOrDev.id ? { ...d, addedToTraining: true } : d))
      );
    }
  }, [authUser, activeRepertoireId]);

  // Keyboard navigation (scoped to active repertoire builder so other tabs keep their own key handlers)
  useBoardKeyNav({
    enabled: studyNavTab === 'repertoire' && screenMode === 'repertoire' && viewMode === 'board' && !isTraining,
    onPrev: navigatePrev,
    onNext: navigateNext,
    onFirst: navigateFirst,
    onLast: navigateLast,
    onFlip: () => setOrientation((o) => (o === 'white' ? 'black' : 'white')),
  });

  // Keep the builder's place (repertoire + line + shown move) in the URL so a reload or a
  // shared link reopens the same position instead of the repertoire dashboard.
  // State, not a ref: the URL writer below must wait for the restored state to render.
  const [urlRestored, setUrlRestored] = useState(false);
  useEffect(() => {
    if (urlRestored || authLoading || !initialLoadDone) return;
    setUrlRestored(true);
    if (pathname !== '/repertoire') return;
    const state = parseRepertoireSearch(window.location.search);
    const rep = state && repertoires.find((r) => r.id === state.repertoireId);
    if (!state || !rep) return;
    const edges: RepertoireEdge[] = replayUciLine(state.ucis).map((m) => {
      const fromNodeId = fenToNodeId(m.fromFen);
      return (
        allEdges.find(
          (e) => e.repertoireId === rep.id && e.fromNodeId === fromNodeId && e.uci === m.uci
        ) ?? {
          fromNodeId,
          toNodeId: fenToNodeId(m.toFen),
          san: m.san,
          uci: m.uci,
          repertoireId: rep.id,
          sortOrder: 0,
        }
      );
    });
    const ply = Math.min(state.ply, edges.length - 1);
    const chess = new Chess();
    for (let i = 0; i <= ply; i++) chess.move(edges[i].san);
    setActiveRepertoireId(rep.id);
    setOrientation(rep.color);
    setMoveHistory(edges);
    setCurrentMoveIndex(ply);
    setCurrentFen(chess.fen());
    setScreenMode('repertoire');
  }, [urlRestored, authLoading, initialLoadDone, pathname, repertoires, allEdges]);

  useEffect(() => {
    if (!urlRestored || isTraining || onboardingRoute || studyNavTab !== 'repertoire') return;
    const search = buildRepertoireSearch(
      screenMode === 'repertoire' && activeRepertoire
        ? {
            repertoireId: activeRepertoire.id,
            ucis: moveHistory.map((e) => e.uci),
            ply: currentMoveIndex,
          }
        : null
    );
    // `/` and `/study` also show the builder; move them to `/repertoire` once a line is open.
    if (window.location.search !== search && (search || pathname === '/repertoire')) {
      window.history.replaceState(null, '', `/repertoire${search}`);
    }
  }, [urlRestored, onboardingRoute, studyNavTab, pathname, isTraining, screenMode, activeRepertoire, moveHistory, currentMoveIndex]);

  const needsOnboarding = shouldShowOnboarding({
    initialLoadDone: !authLoading && initialLoadDone,
    dismissed: onboardingDismissed,
    repertoireCount: repertoires.length,
    isAuthenticated: Boolean(authUser),
    accountOnboarded,
  });

  useEffect(() => {
    if (!needsOnboarding) return;
    // Not from '/': it shows the same view itself, and a crawler sent on would index neither address.
    if (!onboardingRoute && (pathname === '/dashboard' || pathname === '/repertoire' || pathname === '/study')) {
      router.replace('/onboarding');
    }
  }, [needsOnboarding, onboardingRoute, pathname, router]);

  if (authLoading || !initialLoadDone) {
    return <WorkspaceSkeleton />;
  }

  if (onboardingRoute || (needsOnboarding && (pathname === '/' || pathname === '/dashboard' || pathname === '/repertoire' || pathname === '/study'))) {
    return (
      <OnboardingView
        user={authUser}
        // Members land on their dashboard; a new account is sent back here to finish.
        onLogin={() => loginWithGoogle('/dashboard')}
        onSkip={() => {
          dismissOnboarding();
          setScreenMode('dashboard');
          router.push('/dashboard');
        }}
        onAlreadyHaveRepertoire={() => {
          dismissOnboarding();
          setScreenMode('dashboard');
          if (authUser) {
            setNewRepertoireInitialMode('pgn');
            setShowNewRepertoireModal(true);
          } else {
            setSignInPromptOpen(true);
          }
          router.push('/repertoire');
        }}
        onOpenLibrary={(courseId) => {
          dismissOnboarding();
          router.push(courseId ? `/library?course=${encodeURIComponent(courseId)}` : '/library');
        }}
        onOpenBuildFromGames={() => {
          dismissOnboarding();
          setScreenMode('dashboard');
          setShowBuildFromGamesModal(true);
          router.push('/repertoire');
        }}
      />
    );
  }

  const showBottomNav = !isTraining && !(authUser && studyNavTab === 'repertoire' && screenMode === 'repertoire' && viewMode === 'board');

  return (
    <div className="flex h-[100dvh] w-full bg-canvas text-fg overflow-hidden select-none">
      {/* The round feedback button would cover controls in a lesson and in the board and graph editors. */}
      <FeedbackMenu
        hideButton={isTraining || (studyNavTab === 'repertoire' && screenMode === 'repertoire' && viewMode !== 'list')}
      />
      <CornerNoticeStack />
      <FeedbackPrompt />
      <RenewNotice />
      <UnpaidOrderNotice />
      <ReminderInvite />
      <StreakCard />
      <AchievementUnlocked userId={authUser?.id ?? null} onViewAll={() => navigateToTab('achievements')} />

      {/* 1. Desktop Persistent Left Sidebar */}
      <StudySidebar
        activeTab={studyNavTab}
        onSelectTab={navigateToTab}
        className="hidden md:flex"
      />

      {/* 2. Mobile Drawer Navigation */}
      <AnimatePresence>
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-scrim"
              onClick={() => setMobileSidebarOpen(false)}
            />
            <motion.div
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              role="dialog"
              aria-modal="true"
              aria-label={t('Menu')}
              className="relative z-10 w-[260px] h-full bg-rail shadow-2xl"
            >
              <StudySidebar
                activeTab={studyNavTab}
                onSelectTab={(tab) => {
                  navigateToTab(tab);
                  setMobileSidebarOpen(false);
                }}
                onCloseMobile={() => setMobileSidebarOpen(false)}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 3. Main Workspace Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Top bar: only a toolbar inside a repertoire or a drill. Elsewhere it would just repeat the page
            title, so it is gone on desktop and keeps only the menu button on phones. */}
        <header
          className={`shrink-0 h-14 border-b border-line bg-canvas ${showBottomNav ? 'px-6' : 'px-4 sm:px-6'} items-center justify-between gap-3 z-20 ${
            isTraining || (authUser && studyNavTab === 'repertoire' && screenMode === 'repertoire') ? 'flex' : 'flex md:hidden'
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
            {/* Mobile Hamburger toggle */}
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className={`${showBottomNav ? 'hidden' : 'flex md:hidden'} h-9 w-9 items-center justify-center rounded-lg text-fg hover:bg-fg/5 transition-colors`}
              aria-label={t('Open navigation')}
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Back Button if inside repertoire */}
            {authUser && studyNavTab === 'repertoire' && screenMode === 'repertoire' ? (
              <button
                type="button"
                onClick={() => setScreenMode('dashboard')}
                className="flex shrink-0 items-center gap-1.5 text-xs font-bold text-fg-2 hover:text-fg transition-colors cursor-pointer group"
                title={t('Back to My Repertoire')}
              >
                <ChevronLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                <span>{t('Back')}</span>
              </button>
            ) : null}


            {/* Title / Breadcrumb */}
            {authUser && studyNavTab === 'repertoire' && screenMode === 'repertoire' ? (
              <div className="flex min-w-0 items-center gap-2">
                <span className="min-w-0 truncate text-sm font-bold text-fg sm:max-w-md">
                  {activeRepertoire?.name || t('Repertoire')}
                </span>
                <span className="hidden sm:inline-flex shrink-0 rounded-full bg-fg/10 px-2 text-2xs font-bold text-fg">
                  {activeRepertoire?.color === 'white' ? t('White') : t('Black')}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                {/* The page's own h1 carries the same title for screen readers. */}
                <p className="font-narrow text-lg font-bold text-fg">{t(TAB_TITLES[studyNavTab])}</p>
              </div>
            )}
          </div>

          {/* Right Action Controls */}
          <div className="flex shrink-0 items-center gap-2.5">
            {isTraining ? (
              <button
                type="button"
                onClick={() => setIsTraining(false)}
                className="btn-tactile flex items-center gap-1.5 px-3 py-1.5 text-xs"
              >
                <span>{t('Exit Training')}</span>
              </button>
            ) : authUser && studyNavTab === 'repertoire' && screenMode === 'repertoire' ? (
              <div className="flex items-center gap-2">
                {/* 3-way view switcher: Overview, Graph, Board (edit) */}
                <div className="seg-track">
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    aria-pressed={viewMode === 'list'} className={`seg-tab flex items-center gap-1.5 px-3.5 py-2 text-xs cursor-pointer ${
                      viewMode === 'list' ? 'seg-tab-active' : ''
                    }`}
                    title={t('Chapters Overview')}
                  >
                    <List className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{t('Overview')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('graph')}
                    aria-pressed={viewMode === 'graph'} className={`seg-tab flex items-center gap-1.5 px-3.5 py-2 text-xs cursor-pointer ${
                      viewMode === 'graph' ? 'seg-tab-active' : ''
                    }`}
                    title={t('Interactive Diagram Graph View')}
                  >
                    <GitBranch className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{t('Graph')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('board')}
                    aria-pressed={viewMode === 'board'} className={`seg-tab flex items-center gap-1.5 px-3.5 py-2 text-xs cursor-pointer ${
                      viewMode === 'board' ? 'seg-tab-active' : ''
                    }`}
                    title={t('Interactive Board & Moves')}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{t('Board')}</span>
                  </button>
                </div>

                {/* Import & Export PGN Quick Controls */}
                {activeRepertoire && (
                  <div className="hidden sm:flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setPgnModalState({
                          open: true,
                          tab: 'import',
                          repertoireId: activeRepertoire.id,
                        })
                      }
                      className="btn-tactile flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer"
                      title={t('Import & merge PGN or Lichess Study')}
                    >
                      <Upload className="h-3.5 w-3.5 text-fg-2" />
                      <span>{t('Import')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPgnModalState({
                          open: true,
                          tab: 'export',
                          repertoireId: activeRepertoire.id,
                        })
                      }
                      className="btn-tactile flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer"
                      title={t('Export repertoire to PGN (Chessbook trim/full)')}
                    >
                      <Download className="h-3.5 w-3.5 text-ink" />
                      <span>{t('Export')}</span>
                    </button>
                  </div>
                )}

                {/* SRS Schedule Quick Button */}
                <button
                  type="button"
                  onClick={() => setShowSrsSettingsModal(true)}
                  className="btn-tactile hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer"
                  title={t('Configure SRS Intervals (1, 3, 7, 14, 30 days)')}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-fg-2" />
                  <span>{t('SRS')}</span>
                </button>

                {/* Chapters sidebar toggle: only on the board, where the sidebar exists. */}
                {viewMode === 'board' && <button
                  type="button"
                  onClick={() => setChaptersOpen((v) => !v)}
                  aria-pressed={chaptersOpen}
                  className={`hidden md:flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    chaptersOpen
                      ? 'btn-tactile text-ink'
                      : 'btn-tactile'
                  }`}
                  title={t('Toggle Chapters sidebar')}
                >
                  <PanelLeftOpen className="h-3.5 w-3.5" />
                  <span>{t('Chapters')}</span>
                </button>}

              </div>
            ) : null}
          </div>
        </header>

        <DbStatusBanner />

        {/* Scrollable View Area: only this scrolls, the sidebar never moves. Board screens fill it;
            other pages get side gutters, a max width and the footer at the end. The gutter lives here
            only, so every page lines up; views add no horizontal or top padding of their own. */}
        <div ref={scrollAreaRef} className={`flex-1 overflow-y-auto ${fullBleed && viewMode !== 'list' ? '' : '[scrollbar-gutter:stable_both-edges]'} ${!isTraining && !(authUser && studyNavTab === 'repertoire' && screenMode === 'repertoire' && viewMode === 'board') ? 'pb-20 md:pb-0' : ''}`}>
          <div className={fullBleed ? 'h-full' : 'content-scale flex min-h-full flex-col'}>
          <div className={fullBleed ? 'h-full' : `${PAGE_GUTTER} flex-1 pt-6 lg:pt-[2rem]`}>
          {/* Active Training Session */}
          {isTraining && authUser ? (
            <LessonSession
              key={`${trainingMode}|${trainingSide ?? ''}|${trainingFilterLineKeys?.join(',') ?? 'all'}`}
              cards={repertoireCards}
              nodes={nodesMap}
              edges={edgesMap}
              onUpdateCard={handleUpdateCard}
              onComplete={() => setIsTraining(false)}
              orientation={trainingColor}
              repertoireId={activeRepertoire?.id}
              repertoireName={activeRepertoire?.name}
              chapterTitle={trainingTitle ?? undefined}
              lines={repertoireLines}
              filterLineKeys={trainingFilterLineKeys}
              mode={trainingMode}
              newLineAllowance={trainingNewLineAllowance}
              onOpenSrsSettings={() => setShowSrsSettingsModal(true)}
            />
          ) : studyNavTab === 'dashboard' ? (
            <DashboardView
              repertoires={repertoires}
              allCards={allCards}
              allEdges={allEdges}
              onSelectRepertoire={(id) => {
                setActiveRepertoireId(id);
                const selectedRep = repertoires.find((r) => r.id === id);
                if (selectedRep) setOrientation(selectedRep.color);
                setCurrentFen(STARTING_FEN);
                setMoveHistory([]);
                setCurrentMoveIndex(-1);
                setScreenMode('repertoire');
                setViewMode('list');
                router.push('/repertoire');
              }}
              onOpenCreateModal={() => {
                setNewRepertoireInitialMode('scratch');
                setShowNewRepertoireModal(true);
              }}
              onOpenLibrary={() => navigateToTab('library')}
              onOpenPgnModal={(repId, tab) =>
                setPgnModalState({ open: true, tab, repertoireId: repId })
              }
              onDeleteRepertoire={handleDeleteRepertoire}
              onStartReview={(repId) => {
                if (repId) {
                  setActiveRepertoireId(repId);
                  const sel = repertoires.find((r) => r.id === repId);
                  if (sel) setOrientation(sel.color);
                }
                setTrainingMode('review');
                setTrainingFilterLineKeys(null);
                setIsTraining(true);
              }}
              onDrillMistakes={() => {
                setTrainingMode('review');
                setTrainingFilterLineKeys(null);
                setIsTraining(true);
              }}
              onNavigate={(tab) => navigateToTab(tab)}
            />
          ) : studyNavTab === 'repertoire' && !authUser ? (
            <AuthRequiredCard
              icon={BookOpen}
              title={t('Sign in to save your repertoire')}
              description={t('Your opening repertoires, lines, and spaced-repetition progress are stored securely on our server so they stay in sync across every device.')}
              benefits={[
                t('Never lose your repertoire when switching devices'),
                t('Sync spaced-repetition drills and review history'),
                t('Import PGNs, Lichess studies, and courses from the library'),
              ]}
              onSignIn={loginWithGoogle}
            />
          ) : studyNavTab === 'repertoire' ? (
            screenMode === 'dashboard' ? (
              <RepertoireDashboard
                repertoires={repertoires}
                allCards={allCards}
                allEdges={allEdges}
                onSelectRepertoire={(id) => {
                  setActiveRepertoireId(id);
                  const selectedRep = repertoires.find((r) => r.id === id);
                  if (selectedRep) setOrientation(selectedRep.color);
                  setCurrentFen(STARTING_FEN);
                  setMoveHistory([]);
                  setCurrentMoveIndex(-1);
                  setScreenMode('repertoire');
                  // Opening a repertoire from My repertoires starts on its overview; Board is one tap away.
                  setViewMode('list');
                }}
                onOpenCreateModal={() => {
                  setNewRepertoireInitialMode('scratch');
                  setShowNewRepertoireModal(true);
                }}
                onOpenBuildFromGames={() => setShowBuildFromGamesModal(true)}
                onOpenLibrary={() => navigateToTab('library')}
                onOpenOnboarding={reopenOnboarding}
                onOpenPgnModal={(repId, tab) =>
                  setPgnModalState({ open: true, tab, repertoireId: repId })
                }
                onDeleteRepertoire={handleDeleteRepertoire}
                onStartReview={(repId) => {
                  if (repId) {
                    setActiveRepertoireId(repId);
                    const sel = repertoires.find((r) => r.id === repId);
                    if (sel) setOrientation(sel.color);
                  }
                  setTrainingMode('review');
                  setTrainingFilterLineKeys(null);
                  setIsTraining(true);
                }}
                onDrillMistakes={() => {
                  setTrainingMode('review');
                  setTrainingFilterLineKeys(null);
                  setIsTraining(true);
                }}
                onMergeRepertoires={handleMergeRepertoires}
              />
            ) : viewMode === 'board' && activeRepertoire ? (
              <div className="min-h-full lg:h-full flex flex-col lg:flex-row lg:overflow-hidden bg-canvas">
                {/* Left + Center column: [Chapters | Board] stacked above Bottom Dock */}
                <div className="flex-1 flex flex-col min-w-0 min-h-0 lg:h-full lg:overflow-hidden">
                <div className="flex-1 flex flex-col lg:flex-row min-w-0 min-h-0 overflow-hidden">
                {/* Pane 1 (Left): Collapsible Chapters Sidebar + "Learn now!" CTA */}
                {!isMobile && chaptersOpen && (
                  <div className="relative hidden lg:block shrink-0 h-full" style={{ width: panelSizes.left }}>
                    <PanelResizer axis="x" edge="right" label={t('Resize the chapters panel')} {...resizerFor('left', 1)} />
                    <div className="h-full overflow-hidden">
                    <StudyChaptersSidebar
                      repertoire={activeRepertoire}
                      allEdges={allEdges}
                      repertoireLines={repertoireLines}
                      currentFen={currentFen}
                      moveHistory={moveHistory}
                      onSelectLine={handleSelectLine}
                      onJumpToPath={handleJumpToPath}
                      onStartTraining={(filterIds, side, title) =>
                        handleStartTrainingWithMode('learn', filterIds, title, side)
                      }
                      onDeleteMove={handleDeleteMove}
                      onCollapse={() => setChaptersOpen(false)}
                    />
                    </div>
                  </div>
                )}

                {/* Collapsed chapters: a thin rail whose button sits where the collapse button was. */}
                {!isMobile && !chaptersOpen && (
                  <div className="hidden lg:flex h-full w-11 shrink-0 flex-col items-center border-r border-fg/[0.08] bg-surface pt-3.5">
                    <button
                      type="button"
                      onClick={() => setChaptersOpen(true)}
                      className="p-1.5 rounded-lg text-fg-2 hover:text-fg hover:bg-fg/10 transition-colors cursor-pointer"
                      title={t('Expand chapters panel')}
                      aria-label={t('Expand chapters panel')}
                    >
                      <PanelLeftOpen className="h-4 w-4" />
                    </button>
                  </div>
                )}

                {/* Pane 2 & 3 (Center): Board + EvalBar + Floating Action Icons + Bottom Reading/Graph Dock */}
                <div className="flex-1 flex flex-col min-w-0 lg:h-full lg:overflow-hidden">
                  <div className="flex-1 flex flex-col items-center justify-start p-2.5 sm:p-4 overflow-y-auto min-h-0">
                    <div ref={boardAreaRef} className="min-h-0 w-full flex-1 flex flex-col items-center justify-center">
                    <div
                      // A board dragged smaller keeps its eval bar and tool column, centred as one block (24+8 and 8+32 px).
                      style={boardChosenSize ? { maxWidth: `min(100%, ${boardChosenSize + 72}px)` } : undefined}
                      className={`w-full flex flex-col gap-2 ${
                        bottomDockOpen
                          ? 'max-w-[min(460px,100%)] md:max-w-[min(440px,calc(100dvh-330px))]'
                          : 'max-w-[min(520px,100%)] md:max-w-[min(520px,calc(100dvh-160px))]'
                      }`}
                    >
                      {/* Top board status: Turn, Eval, Opening */}
                      <div className="flex items-center justify-between px-1 gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <TurnIndicatorBadge
                            turn={(() => {
                              try {
                                return new Chess(currentFen).turn() === 'w' ? 'white' : 'black';
                              } catch {
                                return 'white';
                              }
                            })()}
                            label={(() => {
                              try {
                                return new Chess(currentFen).turn() === 'w' ? t('White to move') : t('Black to move');
                              } catch {
                                return t('White to move');
                              }
                            })()}
                          />
                          <span className="text-2xs font-bold text-fg-2 truncate">
                            {activeRepertoire.color === 'white' ? t('White repertoire') : t('Black repertoire')}
                          </span>
                        </div>
                        {effectiveEngineScore && (
                          <div className="flex items-center gap-1.5 rounded-md bg-fg/5 border border-fg/10 px-2 py-0.5 text-xs font-semibold tabular-nums text-fg shrink-0">
                            <span>{t('Eval:')}</span>
                            <span className={effectiveEngineScore.value >= 0 ? 'text-win' : 'text-loss'}>
                              {effectiveEngineScore.type === 'mate'
                                ? `${effectiveEngineScore.value > 0 ? '+' : '-'}M${Math.abs(effectiveEngineScore.value)}`
                                : `${effectiveEngineScore.value >= 0 ? '+' : ''}${(effectiveEngineScore.value / 100).toFixed(2)}`}
                            </span>
                            {(liveEngineActive && liveEngine.settings.enabled ? liveEngine.isAnalyzing : isEvaluatingFen) ? (
                              <span className="h-1.5 w-1.5 rounded-full bg-ink animate-pulse" title={t('Evaluating with Stockfish 19 NNUE...')} />
                            ) : effectiveEngineEval?.depth ? (
                              <span className="text-2xs text-fg-3">d{effectiveEngineEval.depth}</span>
                            ) : null}
                          </div>
                        )}
                      </div>

                      {/* Universal 3,865-Line ECO Opening & Book-Move Recognition Banner */}
                      <div className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg bg-surface border border-fg/[0.08]">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <BookOpen className="h-3.5 w-3.5 text-ink shrink-0" />
                          {liveOpening ? (
                            <span className="text-2xs font-semibold text-fg truncate">
                              <strong className="mr-1.5 tabular-nums text-ink">
                                {liveOpening.eco}
                              </strong>
                              {liveOpening.name}
                            </span>
                          ) : (
                            <span className="text-2xs font-medium text-fg-2 truncate">
                              {t('Starting Position · Play or import moves')}
                            </span>
                          )}
                        </div>
                        {liveOpening?.inBook || fenToNodeId(currentFen) === fenToNodeId(STARTING_FEN) ? (
                          <span className="shrink-0 rounded bg-win/15 border border-win/30 px-1.5 py-0.5 text-2xs font-semibold text-win">
                            {t('Book move')}
                          </span>
                        ) : (
                          <span className="shrink-0 rounded bg-fg/5 border border-fg/10 px-1.5 py-0.5 text-2xs font-semibold text-fg-2">
                            {t('Out of book')}
                          </span>
                        )}
                      </div>

                      {/* Arrow Layer Options Bar */}
                      <div className="flex flex-wrap items-center justify-between gap-1.5 px-1 text-2xs">
                        {/* One row always: chips shrink their padding and the row scrolls sideways only if the board is very narrow. */}
                        <div className="flex min-w-0 flex-nowrap items-center gap-1 overflow-x-auto [scrollbar-width:none]">
                          <span className="mr-0.5 shrink-0 text-fg-3" title={t('Board arrows')} aria-label={t('Board arrows')}>
                            <MoveUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                          {([
                            { key: 'showRepertoire', label: t('In repertoire'), dot: 'bg-win', needsEngine: false },
                            { key: 'showMostPopular', label: t('Popular'), dot: 'bg-warn', needsEngine: true },
                            { key: 'showBestWinRate', label: t('Wins most'), dot: 'bg-[#A855F7]', needsEngine: true },
                            { key: 'showEngine', label: t('Engine'), dot: 'bg-[#3B82F6]', needsEngine: true },
                          ] as const).map((item) => {
                            const active = arrowOptions[item.key];
                            const gatedOff = item.needsEngine && !liveEngine.settings.enabled;
                            return (
                              <button
                                key={item.key}
                                type="button"
                                aria-pressed={active}
                                title={
                                  gatedOff
                                    ? t('Turn on Engine to show community database and engine arrows')
                                    : undefined
                                }
                                onClick={() => toggleArrowOption(item.key)}
                                aria-label={t('Arrows:') + ' ' + item.label}
                                className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border px-1.5 py-0.5 font-medium transition-colors cursor-pointer ${
                                  active
                                    ? 'border-line-strong bg-surface text-fg'
                                    : 'border-transparent bg-sunken/70 text-fg-3 hover:text-fg-2'
                                } ${gatedOff ? 'opacity-50' : ''}`}
                              >
                                <span className={`h-1.5 w-1.5 rounded-full ${active ? item.dot : 'bg-fg-3/50'}`} />
                                <span>{item.label}</span>
                              </button>
                            );
                          })}
                        </div>

                        {isMobile && !liveEngine.settings.enabled && (
                          <button
                            type="button"
                            onClick={() => liveEngine.updateSettings({ enabled: true })}
                            className="inline-flex items-center gap-1 rounded-md border border-line-strong bg-surface px-2 py-0.5 text-2xs font-medium text-fg-2 hover:text-ink cursor-pointer"
                          >
                            <span>{t('Mobile lite · Enable engine')}</span>
                          </button>
                        )}
                      </div>
                      {/* EvalBar + ChessBoard + vertical board controls */}
                      <div className="flex items-stretch gap-2 min-w-0">
                        <div className="w-5 sm:w-6 shrink-0 rounded-lg overflow-hidden bg-fg/5 border border-fg/10">
                          <EvalBar score={effectiveEngineScore} orientation={orientation} />
                        </div>

                        <div className="flex-1 min-w-0">
                          <ChessBoard
                            align="start"
                            onChosenSize={setBoardChosenSize}
                            boundsRef={boardAreaRef}
                            boundsInset={72}
                            fen={currentFen}
                            orientation={orientation}
                            onMove={handleMove}
                            onSelectSquare={setSelectedBoardSquare}
                            interactive={true}
                            lastMove={lastMove}
                            arrows={boardArrows}
                            heatmapTags={boardHeatmapTags}
                            showCoordinates={true}
                          />
                        </div>

                        {/* Action icons beside the board (hidden on phones to maximize board width) */}
                        <div className="hidden sm:flex flex-col gap-1.5 shrink-0 pt-1">
                          <button
                            type="button"
                            onClick={() => setHeatmapEnabled((v) => !v)}
                            className={`h-8 w-8 flex items-center justify-center cursor-pointer ${
                              heatmapEnabled
                                ? 'btn-primary'
                                : 'btn-tactile text-fg-2 hover:text-fg'
                            }`}
                            title={
                              heatmapEnabled
                                ? t('Hide the evaluation heatmap')
                                : t('Show the evaluation heatmap on the board')
                            }
                          >
                            <FlameIcon className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}
                            className="btn-tactile h-8 w-8 text-fg flex items-center justify-center cursor-pointer"
                            title={t('Flip Board (F)')}
                            aria-label={t('Flip Board (F)')}
                          >
                            <FlipBoardIcon className="h-4 w-4" />
                          </button>
                          {sideTab !== 'builder' && <button
                            type="button"
                            onClick={() => setSideTab('builder')}
                            className="btn-tactile h-8 w-8 text-fg flex items-center justify-center cursor-pointer"
                            title={t('Open Builder Lookup')}
                          >
                            <SearchIcon className="h-4 w-4" />
                          </button>}
                        </div>
                      </div>

                      {/* Bottom navigation: responsive wrap on phones with quick flip/heatmap toggles, centred grid on desktop. */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:pl-8 lg:pr-10 lg:pt-1">
                        <div className="flex items-center gap-1 sm:hidden">
                          <button
                            type="button"
                            onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}
                            className="btn-tactile flex h-9 w-9 items-center justify-center text-fg cursor-pointer"
                            title={t('Flip Board (F)')}
                            aria-label={t('Flip Board (F)')}
                          >
                            <FlipBoardIcon className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setHeatmapEnabled((v) => !v)}
                            className={`flex h-9 w-9 items-center justify-center cursor-pointer ${
                              heatmapEnabled ? 'btn-primary' : 'btn-tactile text-fg-2'
                            }`}
                            title={heatmapEnabled ? t('Hide the evaluation heatmap') : t('Show the evaluation heatmap on the board')}
                            aria-label={heatmapEnabled ? t('Hide the evaluation heatmap') : t('Show the evaluation heatmap on the board')}
                          >
                            <FlameIcon className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="hidden lg:block" />
                        <div className="flex items-center gap-1.5">
                          <button type="button" onClick={navigateFirst} className="btn-tactile flex h-9 w-9 items-center justify-center cursor-pointer" title={t('First Move (Home)')} aria-label={t('First Move (Home)')}>
                            <ChevronsLeft className="h-4 w-4 stroke-[2.25]" />
                          </button>
                          <button type="button" onClick={navigatePrev} className="btn-tactile flex h-9 w-9 items-center justify-center cursor-pointer" title={t('Previous Move (Left)')} aria-label={t('Previous Move (Left)')}>
                            <ChevronLeft className="h-4 w-4 stroke-[2.25]" />
                          </button>
                          <button type="button" onClick={navigateNext} className="btn-tactile flex h-9 w-9 items-center justify-center cursor-pointer" title={t('Next Move (Right)')} aria-label={t('Next Move (Right)')}>
                            <ChevronRight className="h-4 w-4 stroke-[2.25]" />
                          </button>
                          <button type="button" onClick={navigateLast} className="btn-tactile flex h-9 w-9 items-center justify-center cursor-pointer" title={t('Last Move (End)')} aria-label={t('Last Move (End)')}>
                            <ChevronsRight className="h-4 w-4 stroke-[2.25]" />
                          </button>
                        </div>
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleStartTrainingWithMode(trainingMode)}
                            className="btn-primary flex items-center gap-1.5 whitespace-nowrap px-3.5 py-1.5 text-xs cursor-pointer lg:hidden"
                          >
                            <GraduationCap className="h-3.5 w-3.5 stroke-[2.5]" />
                            <span>{t('Learn Study')}</span>
                          </button>
                        </div>
                      </div>

                    </div>
                    </div>
                  </div>

                </div>
                </div>

                  {/* Center-Bottom Docked Reading | Graph + Next line to prepare (spans Left + Center) */}
                  {!isMobile && (
                  <div className="relative hidden md:block">
                    {bottomDockOpen && <PanelResizer axis="y" edge="top" label={t('Resize the bottom panel')} {...resizerFor('dock', -1)} />}
                    <InlineStudyDock
                      bodyHeight={panelSizes.dock}
                      dag={dag}
                      repertoireId={activeRepertoire.id}
                      repertoireColor={activeRepertoire.color}
                      allEdges={allEdges}
                      currentFen={currentFen}
                      moveHistory={moveHistory}
                      currentMoveIndex={currentMoveIndex}
                      candidateMoves={dockCandidateMoves}
                      collapsed={!bottomDockOpen}
                      onToggleCollapse={() => setBottomDockOpen((v) => !v)}
                      onJumpToMoveIndex={navigateToMove}
                      onSelectGraphPath={(edges, targetFen) => {
                        setMoveHistory(edges);
                        setCurrentMoveIndex(edges.length - 1);
                        setCurrentFen(targetFen);
                      }}
                      onJumpToGap={(gap) => handleJumpToPath(gap.movePath, gap.fen)}
                      onPlayMove={handleExplorerMove}
                      onDeleteMove={handleDeleteMove}
                      onPromoteMove={handlePromoteMove}
                      onHoverMove={setHoverPreviewUci}
                    />
                  </div>
                  )}
                </div>

                {/* Pane 4 (Right): Live SF 19 NNUE Bar + tabs (Builder | Opponent | Comments | Explorer | Info) */}
                <div
                  className="relative w-full lg:w-[var(--right-w)] shrink-0 border-t lg:border-t-0 lg:border-l border-fg/[0.08] bg-surface flex flex-col min-h-[520px] lg:min-h-0 lg:h-full"
                  style={{ '--right-w': `${panelSizes.right}px` } as React.CSSProperties}
                >
                  <div className="hidden lg:contents">
                    <PanelResizer axis="x" edge="left" label={t('Resize the side panel')} {...resizerFor('right', -1)} />
                  </div>
                  {/* Live Stockfish 19 NNUE + Lichess cloud eval bar */}
                  <LiveEngineBar
                    engine={liveEngine}
                    fen={currentFen}
                    orientation={orientation}
                    onPlayMoves={handlePlayPvSequence}
                    defaultShowLines={false}
                    className="m-2.5 mb-1.5 shrink-0"
                  />

                  <div className="px-2.5 pb-1 shrink-0">
                    <div className="seg-track flex w-full">
                      {[
                        { id: 'builder' as const, label: t('Builder'), icon: Hammer },
                        { id: 'opponent' as const, label: t('Opponent'), icon: UserSearch },
                        { id: 'comments' as const, label: t('Comments'), icon: MessageSquare },
                        { id: 'info' as const, label: t('Info'), icon: Info },
                      ].map((tab) => {
                        const Icon = tab.icon;
                        const isActive = sideTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setSideTab(tab.id)}
                            aria-pressed={isActive} className={`seg-tab flex flex-1 min-w-0 items-center justify-center gap-1.5 px-2 py-1.5 text-xs whitespace-nowrap cursor-pointer ${
                              isActive ? 'seg-tab-active' : ''
                            }`}
                          >
                            <Icon className="hidden h-3.5 w-3.5 shrink-0 sm:block" />
                            <span className="truncate">{tab.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto p-3">
                    {sideTab === 'builder' || sideTab === 'comments' || sideTab === 'info' ? (
                      <ChessbookBuilderPanel
                        mode={sideTab === 'comments' ? 'comments' : sideTab === 'info' ? 'info' : 'builder'}
                        repertoire={activeRepertoire}
                        dag={dag}
                        currentFen={currentFen}
                        moveHistory={moveHistory}
                        currentMoveIndex={currentMoveIndex}
                        engineEval={effectiveEngineEval}
                        scoutedOpponent={scoutedOpponentSample}
                        onOpenOpponentScout={() => setSideTab('opponent')}
                        onPlayMove={handleExplorerMove}
                        onJumpToPath={handleJumpToPath}
                        onDeleteMove={handleDeleteMove}
                        onPromoteMove={handlePromoteMove}
                        onAnnotateMove={handleAnnotateMove}
                        onBatchAddMoves={handleBatchAddMoves}
                        onStartTraining={() => handleStartTrainingWithMode(trainingMode)}
                        onOpenPgnModal={(tab) =>
                          setPgnModalState({
                            open: true,
                            tab,
                            repertoireId: activeRepertoire.id,
                          })
                        }
                        onHoverMove={setHoverPreviewUci}
                      />
                    ) : (
                      <OpponentScoutPanel
                        currentFen={currentFen}
                        repertoireId={activeRepertoire.id}
                        repertoireColor={activeRepertoire.color}
                        dag={dag}
                        sample={scoutedOpponentSample}
                        onSampleLoaded={setScoutedOpponentSample}
                        onPlayMove={handleExplorerMove}
                        onBatchAddMoves={handleBatchAddMoves}
                        onHoverMove={setHoverPreviewUci}
                      />
                    )}
                  </div>
                </div>
              </div>
            ) : viewMode === 'graph' && activeRepertoire ? (
              <div className="w-full h-full overflow-hidden">
                <RepertoireGraph
                  repertoire={activeRepertoire}
                  allNodes={allNodes}
                  allEdges={allEdges}
                  allCards={allCards}
                  onBack={() => setScreenMode('dashboard')}
                  onStartTrainingNode={() => handleStartTrainingWithMode(trainingMode)}
                  onUpdateNode={(updatedNode) => {
                    setAllNodes((prev) => prev.map((n) => (n.id === updatedNode.id ? updatedNode : n)));
                  }}
                />
              </div>
            ) : activeRepertoire ? (
              <RepertoireDetail
                repertoire={activeRepertoire}
                allNodes={allNodes}
                allEdges={allEdges}
                allCards={allCards}
                onStartTraining={handleStartTrainingWithMode}
                onOpenGraph={() => setViewMode('graph')}
                onSelectChapter={handleSelectChapter}
                onEditRepertoire={() => {
                  setSideTab('builder');
                  setViewMode('board');
                }}
                onOpenSettings={() => setShowSrsSettingsModal(true)}
                onDeleteRepertoire={() => handleDeleteRepertoire(activeRepertoire.id)}
              />
            ) : null
          ) : studyNavTab === 'games' ? (
            <GamesDashboard
              repertoires={repertoires}
              allEdges={allEdges}
              allNodes={allNodes}
              onAddToTraining={handleAddDeviationToTraining}
            />
          ) : studyNavTab === 'scout' ? (
            <ScoutView
              repertoires={repertoires}
              sample={scoutedOpponentSample}
              onSampleLoaded={setScoutedOpponentSample}
              onAddLine={(moves, repertoireId) => handleBatchAddMoves(moves, repertoireId)}
            />
          ) : studyNavTab === 'blunder-review' ? (
            <MistakeReviewView />
          ) : studyNavTab === 'statistics' ? (
            !authUser ? (
              <AuthRequiredCard
                icon={BarChart3}
                title={t('Training statistics')}
                description={t('Sign in to track your review accuracy, streaks, and repertoire coverage synced to your account.')}
                onSignIn={loginWithGoogle}
              />
            ) : (
              <StatisticsDashboard
                repertoires={repertoires}
                allEdges={allEdges}
                allNodes={allNodes}
                onOpenRepertoire={(id) => {
                  setActiveRepertoireId(id);
                  navigateToTab('repertoire');
                  setScreenMode('repertoire');
                }}
              />
            )
          ) : studyNavTab === 'explorer' ? (
            <ExplorerView repertoires={repertoires} allNodes={allNodes} allEdges={allEdges} cards={allCards} />
          ) : studyNavTab === 'puzzles' ? (
            <PuzzlesView />
          ) : studyNavTab === 'middlegame' ? (
            <MiddlegameView />
          ) : studyNavTab === 'endgames' ? (
            <EndgameView />
          ) : studyNavTab === 'library' ? (
            <LibraryView onAddCourseToRepertoire={handleAddLibraryCourse} repertoires={repertoires} />
          ) : studyNavTab === 'leaderboard' ? (
            <LeaderboardView />
          ) : studyNavTab === 'achievements' ? (
            !authUser ? (
              <AuthRequiredCard
                icon={Award}
                title={t('Achievements')}
                description={t('Sign in to unlock milestones and keep your study progress saved across devices.')}
                onSignIn={loginWithGoogle}
              />
            ) : (
              <AchievementsView />
            )
          ) : studyNavTab === 'profile' ? (
            !authUser ? (
              <AuthRequiredCard
                icon={Award}
                title={t('My profile')}
                description={t('Sign in to see your level, streaks and review history.')}
                onSignIn={loginWithGoogle}
              />
            ) : (
              <ProfileView />
            )
          ) : studyNavTab === 'settings' ? (
            !authUser ? (
              <AuthRequiredCard
                icon={Settings}
                title={t('Settings')}
                description={t('Sign in to manage your profile, board look and linked accounts.')}
                onSignIn={loginWithGoogle}
              />
            ) : (
              <SettingsView />
            )
          ) : studyNavTab === 'pricing' ? (
            <PricingView />
          ) : studyNavTab === 'about' ? (
            <AboutView />
          ) : null}
          </div>
          {!fullBleed && <WorkspaceFooter gutter={PAGE_GUTTER} />}
          </div>
        </div>
      </div>

      {showBottomNav && (
        <MobileBottomNav
          activeTab={studyNavTab}
          onSelectTab={navigateToTab}
          menuOpen={mobileSidebarOpen}
          onOpenMenu={() => setMobileSidebarOpen(true)}
        />
      )}

      {boardLessonDue && activeRepertoire && <FirstLessonNotice name={activeRepertoire.name} onStart={() => handleStartTrainingWithMode('learn')} />}
      <ActionToast toast={actionToast} onClose={closeActionToast} />
      <PremiumDialog />
      <NoticeDialog />
      <OfferDialog />

      <SignInDialog
        open={signInPromptOpen}
        title={t('Sign in to save your repertoire')}
        description={t('Repertoires and drills are saved to your account, so they are on every device and never lost.')}
        onSignIn={loginWithGoogle}
        onClose={closeSignInPrompt}
      />

      {/* New Repertoire Modal */}
      <NewRepertoireModal
        isOpen={showNewRepertoireModal}
        initialMode={newRepertoireInitialMode}
        onClose={() => {
          setShowNewRepertoireModal(false);
          setNewRepertoireInitialMode('scratch');
        }}
        onCreate={handleCreateNewRepertoire}
        onOpenGameSync={() => {
          setShowNewRepertoireModal(false);
          setShowBuildFromGamesModal(true);
        }}
      />

      {/* PGN Import & Export Modal (Chessbook Trim / Full + Merge) */}
      <PgnImportExportModal
        isOpen={pgnModalState.open}
        initialTab={pgnModalState.tab}
        repertoire={
          repertoires.find((r) => r.id === pgnModalState.repertoireId) || activeRepertoire
        }
        dag={dag}
        onClose={() => setPgnModalState((prev) => ({ ...prev, open: false }))}
        onImportPgn={handleImportPgnIntoRepertoire}
      />

      {/* Build Repertoire From Games Modal */}
      <BuildFromGamesModal
        isOpen={showBuildFromGamesModal}
        onClose={() => setShowBuildFromGamesModal(false)}
        onRepertoireCreated={async (newRepId) => {
          await refreshDatabase();
          setActiveRepertoireId(newRepId);
          navigateToTab('repertoire');
          setScreenMode('repertoire');
        }}
        existingRepertoires={repertoires}
      />

      {/* SRS Schedule Settings Modal (1, 3, 7, 14, 30 Days or FSRS-6) */}
      <SrsSettingsModal
        isOpen={showSrsSettingsModal}
        onClose={() => setShowSrsSettingsModal(false)}
        repertoireId={activeRepertoire?.id}
        repertoireName={activeRepertoire?.name}
      />
    </div>
  );
}
