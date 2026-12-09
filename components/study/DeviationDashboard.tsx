'use client';

import { useState, useCallback, useMemo } from 'react';
import {
  AlertTriangle,
  Search,
  Download,
  Loader2,
  ExternalLink,
  Plus,
  Play,
  CheckCircle2,
  Zap,
  TrendingDown,
  Sparkles,
  BookOpen,
  Filter,
  Check,
} from 'lucide-react';
import type { DeviationReport, ImportedGame, Repertoire } from '@/types/chess';
import { fetchLichessGames, fetchLichessUser } from '@/lib/api/lichess';
import { fetchChessComGames, fetchChessComProfile } from '@/lib/api/chesscom';
import { ChessComLogoIcon, LichessLogoIcon, PlatformLogo } from '@/components/icons/PlatformIcons';
import { detectDeviations, type AnalysisSummary } from '@/lib/chess/deviations';
import { RepertoireDAG, fenToNodeId } from '@/lib/chess/dag';
import { db } from '@/lib/db';

interface DeviationDashboardProps {
  deviations: DeviationReport[];
  onAddToTraining: (deviation: DeviationReport) => void;
  dag?: RepertoireDAG;
  activeRepertoire?: Repertoire | null;
  onDeviationsDetected?: (newDevs: DeviationReport[]) => void;
  onAddMoveToRepertoire?: (fen: string, san: string) => void;
}

export default function DeviationDashboard({
  deviations,
  onAddToTraining,
  dag,
  activeRepertoire,
  onDeviationsDetected,
  onAddMoveToRepertoire,
}: DeviationDashboardProps) {
  const [platform, setPlatform] = useState<'lichess' | 'chesscom'>('lichess');
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [games, setGames] = useState<ImportedGame[]>([]);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [summary, setSummary] = useState<AnalysisSummary | null>(null);
  const [filterType, setFilterType] = useState<'all' | 'player' | 'opponent'>('all');

  // Popular test usernames for 1-click test
  const quickUsers = useMemo(() => {
    return platform === 'lichess'
      ? ['penguingm1', 'german11', 'thibault']
      : ['hikaru', 'magnuscarlsen', 'danyanych'];
  }, [platform]);

  // Fetch real games from Lichess or Chess.com API
  const handleFetch = useCallback(async (userToFetch?: string) => {
    const targetUser = (userToFetch || username).trim();
    if (!targetUser) return;

    setLoading(true);
    setFetchError(null);
    setSummary(null);

    try {
      let fetchedGames: ImportedGame[];
      if (platform === 'lichess') {
        fetchedGames = await fetchLichessGames(targetUser, 30);
      } else {
        fetchedGames = await fetchChessComGames(targetUser, 2);
      }

      setGames(fetchedGames);

      // Automatically run deviation detection if DAG & repertoire exist
      if (dag && activeRepertoire && fetchedGames.length > 0) {
        setAnalyzing(true);
        const result = await detectDeviations(fetchedGames, dag, targetUser, activeRepertoire, {
          maxGames: 30,
          evaluate: true,
        });

        setSummary(result);

        // Save newly found deviations to DB
        if (result.deviations.length > 0) {
          for (const dev of result.deviations) {
            await db.deviations.put(dev);
          }
          if (onDeviationsDetected) {
            onDeviationsDetected(result.deviations);
          }
        }
      }
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : 'Không thể tải ván cờ');
    } finally {
      setLoading(false);
      setAnalyzing(false);
    }
  }, [platform, username, dag, activeRepertoire, onDeviationsDetected]);

  // Filter deviations
  const displayDeviations = useMemo(() => {
    const list = summary?.deviations || deviations;
    if (filterType === 'player') return list.filter((d) => !d.isOpponentDeviation);
    if (filterType === 'opponent') return list.filter((d) => d.isOpponentDeviation);
    return list;
  }, [summary, deviations, filterType]);

  const undrilledCount = useMemo(() => {
    return displayDeviations.filter((d) => !d.addedToTraining && !d.drilled).length;
  }, [displayDeviations]);

  const handleDrillAll = () => {
    for (const dev of displayDeviations) {
      if (!dev.addedToTraining && !dev.drilled) {
        onAddToTraining(dev);
      }
    }
  };

  return (
    <div className="flex flex-col gap-5 text-fg">
      {/* Header Info */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-fg flex items-center gap-2">
            <Zap className="h-5 w-5 text-win" />
            Real-Game Sync & Deviation Finder
          </h2>
          <p className="text-xs text-fg-2 mt-0.5">
            Tải ván đấu thực tế từ Lichess / Chess.com và tự động phát hiện nước đi lệch khỏi Repertoire DAG ({activeRepertoire?.name || 'Repertoire'})
          </p>
        </div>
      </div>

      {/* Sync Games Control Card */}
      <div className="rounded-2xl border border-fg/10 bg-surface p-5">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-fg">
          <Download className="h-4 w-4 text-win" />
          Đồng bộ ván đấu trực tiếp
        </h3>

        {/* Platform Selector */}
        <div className="flex items-center gap-2 mb-3">
          <button
            type="button"
            onClick={() => setPlatform('lichess')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              platform === 'lichess'
                ? 'bg-win text-fg'
                : 'bg-fg/5 text-fg-2 hover:text-fg hover:bg-fg/10'
            }`}
          >
            <LichessLogoIcon size={14} />
            <span>Lichess.org (NDJSON API)</span>
          </button>
          <button
            type="button"
            onClick={() => setPlatform('chesscom')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              platform === 'chesscom'
                ? 'bg-win text-fg'
                : 'bg-fg/5 text-fg-2 hover:text-fg hover:bg-fg/10'
            }`}
          >
            <ChessComLogoIcon size={14} />
            <span>Chess.com (Public REST API)</span>
          </button>
        </div>

        {/* Username Input and Fetch Button */}
        <div className="flex gap-2">
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder={`Nhập username ${platform === 'lichess' ? 'Lichess' : 'Chess.com'}...`}
            className="flex-1 rounded-xl border border-fg/15 bg-sunken px-3.5 py-2.5 text-xs text-fg placeholder-fg-3 outline-none transition-colors focus:border-win"
            onKeyDown={(e) => e.key === 'Enter' && handleFetch()}
          />
          <button
            type="button"
            onClick={() => handleFetch()}
            disabled={loading || !username.trim()}
            className="flex items-center gap-1.5 rounded-xl bg-win px-5 py-2.5 text-xs font-bold text-fg transition-colors hover:bg-win disabled:opacity-50 cursor-pointer shrink-0"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            <span>{loading ? 'Đang tải...' : 'Tải & Phân tích'}</span>
          </button>
        </div>

        {/* Quick Test Presets */}
        <div className="mt-2.5 flex items-center gap-2 text-2xs text-fg-2">
          <span>Thử nhanh với:</span>
          {quickUsers.map((u) => (
            <button
              key={u}
              type="button"
              onClick={() => {
                setUsername(u);
                handleFetch(u);
              }}
              className="rounded bg-fg/5 px-2 py-0.5 text-fg hover:bg-win/20 hover:text-win transition-colors cursor-pointer font-mono"
            >
              @{u}
            </button>
          ))}
        </div>

        {fetchError && (
          <p className="mt-3 text-xs text-loss bg-loss/10 border border-loss/20 rounded-lg p-2.5">
            {fetchError}
          </p>
        )}

        {/* Live sync stats */}
        {games.length > 0 && (
          <div className="mt-3 flex items-center justify-between text-xs text-fg border-t border-fg/10 pt-3">
            <span className="flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-win shrink-0" />
              <span>
                Đã tải <strong className="text-fg">{games.length} ván đấu thực tế</strong> từ {platform === 'lichess' ? 'Lichess' : 'Chess.com'}
              </span>
            </span>
            {analyzing && (
              <span className="flex items-center gap-1.5 text-ink">
                <Loader2 className="h-3 w-3 animate-spin" />
                Đang đối chiếu Repertoire DAG & Cloud Stockfish...
              </span>
            )}
          </div>
        )}
      </div>

      {/* Analysis Summary Card */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-fg/10 bg-fg/[0.03] p-4 text-center">
            <span className="text-2xl font-bold text-fg font-mono">{summary.totalAnalyzed}</span>
            <p className="text-2xs text-fg-2 mt-1">
              Ván đã đối chiếu
            </p>
          </div>
          <div className="rounded-xl border border-loss/20 bg-loss/10 p-4 text-center">
            <span className="text-2xl font-bold text-loss font-mono">
              {summary.playerDeviations}
            </span>
            <p className="text-2xs text-loss mt-1">
              Bạn đi chệch Repertoire
            </p>
          </div>
          <div className="rounded-xl border border-ink/20 bg-ink/10 p-4 text-center">
            <span className="text-2xl font-bold text-ink font-mono">
              {summary.opponentDeviations}
            </span>
            <p className="text-2xs text-ink mt-1">
              Đối thủ đi nước mới (Novelty)
            </p>
          </div>
        </div>
      )}

      {/* Deviations List */}
      <div className="rounded-2xl border border-fg/10 bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 border-b border-fg/[0.08] pb-3">
          <div className="flex items-center gap-3">
            <h3 className="flex items-center gap-2 text-sm font-bold text-fg">
              <AlertTriangle className="h-4 w-4 text-ink" />
              Danh sách lệch chuẩn ({displayDeviations.length})
            </h3>
            {undrilledCount > 0 && (
              <button
                type="button"
                onClick={handleDrillAll}
                className="flex items-center gap-1.5 rounded-lg bg-win hover:bg-win text-fg px-2.5 py-1 text-2xs font-bold transition cursor-pointer"
                title="Thêm tất cả các nước lệch này vào hàng đợi luyện tập FSRS"
              >
                <Zap className="h-3 w-3 fill-fg" />
                <span>Luyện tập ngay ({undrilledCount})</span>
              </button>
            )}
          </div>

          {/* Filter options */}
          <div className="flex items-center gap-1 rounded-lg bg-sunken border border-fg/10 p-0.5 text-2xs">
            <button
              type="button"
              onClick={() => setFilterType('all')}
              className={`rounded px-2.5 py-1 font-semibold transition-colors cursor-pointer ${
                filterType === 'all' ? 'bg-fg/20 text-fg' : 'text-fg-2 hover:text-fg'
              }`}
            >
              Tất cả
            </button>
            <button
              type="button"
              onClick={() => setFilterType('player')}
              className={`rounded px-2.5 py-1 font-semibold transition-colors cursor-pointer ${
                filterType === 'player' ? 'bg-loss/30 text-loss' : 'text-fg-2 hover:text-fg'
              }`}
            >
              Bạn đi sai
            </button>
            <button
              type="button"
              onClick={() => setFilterType('opponent')}
              className={`rounded px-2.5 py-1 font-semibold transition-colors cursor-pointer ${
                filterType === 'opponent' ? 'bg-ink/30 text-ink' : 'text-fg-2 hover:text-fg'
              }`}
            >
              Nước mới đối thủ
            </button>
          </div>
        </div>

        {displayDeviations.length === 0 ? (
          <div className="py-12 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-win/60 mb-2" />
            <p className="text-sm font-medium text-fg">
              Không có độ lệch nào trong danh sách.
            </p>
            <p className="text-xs text-fg-3 mt-1 max-w-sm mx-auto">
              Nhập tên người chơi ở trên và nhấn &quot;Tải &amp; Phân tích&quot; để tìm các nước đi bạn hoặc đối thủ đã lệch khỏi Repertoire.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[500px] overflow-y-auto [scrollbar-width:thin]">
            {displayDeviations.map((dev, i) => (
              <div
                key={dev.id ?? i}
                className="rounded-xl border border-fg/[0.08] bg-fg/[0.02] p-3.5 transition-colors hover:bg-fg/[0.05]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-fg/10 px-1.5 py-0.5 font-mono text-2xs text-fg">
                        Nước {Math.ceil(dev.deviationPly / 2)} (Ply {dev.deviationPly})
                      </span>

                      {dev.eventType === 'error' ? (
                        dev.engineCategory === 'blunder' ? (
                          <span className="rounded-full bg-loss/20 border border-loss/40 px-2 py-0.5 text-2xs font-bold text-loss">
                            Blunder (??)
                          </span>
                        ) : dev.engineCategory === 'mistake' ? (
                          <span className="rounded-full bg-warn/20 border border-warn/40 px-2 py-0.5 text-2xs font-bold text-warn">
                            Mistake (?)
                          </span>
                        ) : (
                          <span className="rounded-full bg-ink/20 border border-ink/40 px-2 py-0.5 text-2xs font-bold text-ink">
                            Inaccuracy (?!)
                          </span>
                        )
                      ) : dev.isOpponentDeviation ? (
                        <span className="rounded-full bg-ink/20 border border-ink/40 px-2 py-0.5 text-2xs font-bold text-ink">
                          Opponent Novelty
                        </span>
                      ) : (
                        <span className="rounded-full bg-ink/20 border border-ink/40 px-2 py-0.5 text-2xs font-bold text-ink">
                          Repertoire Deviation
                        </span>
                      )}

                      <span className="inline-flex items-center gap-1.5 text-2xs text-fg-2">
                        <PlatformLogo platform={dev.platform} size={12} />
                        <span>
                          {dev.platform === 'lichess' ? 'Lichess' : 'Chess.com'} · @{dev.playerUsername} ({dev.playerColor})
                        </span>
                      </span>
                    </div>

                    <p className="text-sm text-fg pt-0.5">
                      Đã đi: <span className="font-mono font-bold text-loss bg-loss/10 px-1.5 py-0.5 rounded">{dev.playedMove}</span>
                      {dev.preparedMove ? (
                        <>
                          {' '}thay vì nước chuẩn bị:{' '}
                          <span className="font-mono font-bold text-win bg-win/10 px-1.5 py-0.5 rounded">
                            {dev.preparedMove}
                          </span>
                        </>
                      ) : (
                        <span className="text-xs text-fg-2 ml-1 italic">
                          (Chưa có nước chuẩn bị đối phó trong Repertoire)
                        </span>
                      )}
                    </p>

                    {dev.centipawnLoss !== undefined && (
                      <p className="text-2xs text-ink flex items-center gap-1">
                        <TrendingDown className="h-3 w-3" />
                        Độ tổn thất Centipawn: ~{dev.centipawnLoss} cp
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {onAddMoveToRepertoire && dev.isOpponentDeviation && (
                      <button
                        type="button"
                        onClick={() => onAddMoveToRepertoire(dev.positionFen, dev.playedMove)}
                        className="flex items-center gap-1 rounded-lg bg-ink/15 border border-ink/30 px-2.5 py-1 text-2xs font-bold text-ink hover:bg-ink/25 transition-colors cursor-pointer"
                        title="Thêm nước này vào Repertoire DAG"
                      >
                        <BookOpen className="h-3 w-3" /> + Repertoire
                      </button>
                    )}

                    {!dev.addedToTraining ? (
                      <button
                        type="button"
                        onClick={() => onAddToTraining(dev)}
                        className="flex items-center gap-1 rounded-lg bg-win/20 border border-win/40 px-2.5 py-1 text-2xs font-bold text-win hover:bg-win/30 transition-colors cursor-pointer"
                        title="Đưa vào lịch ôn tập FSRS hôm nay"
                      >
                        <Plus className="h-3 w-3" /> Luyện tập (FSRS)
                      </button>
                    ) : (
                      <span className="flex items-center gap-1 text-2xs font-semibold text-win bg-win/10 px-2 py-0.5 rounded">
                        <CheckCircle2 className="h-3 w-3" /> Đã xếp lịch
                      </span>
                    )}

                    {dev.gameId && (
                      <a
                        href={
                          dev.platform === 'lichess'
                            ? `https://lichess.org/${dev.gameId}`
                            : `https://www.chess.com/game/live/${dev.gameId}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-center h-6 w-6 rounded-lg bg-fg/5 text-fg-2 hover:text-fg hover:bg-fg/10 transition-colors"
                        title="Xem ván gốc"
                      >
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
