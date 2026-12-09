'use client';

import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/db';
import { useAuth } from '@/lib/auth/useAuth';
import { Trophy, Fire, ArrowUp, ArrowDown } from '@phosphor-icons/react';

interface LeaderboardUser {
  rank: number;
  username: string;
  avatar: string;
  avatarUrl?: string;
  xp: number;
  streak: number;
  level: number;
  leagueZone: 'promote' | 'safe' | 'relegate';
  isCurrentUser?: boolean;
}

const PEER_PLAYERS: LeaderboardUser[] = [
  { rank: 1, username: 'GrandmasterFlow', avatar: 'GF', xp: 14250, streak: 18, level: 8, leagueZone: 'promote' },
  { rank: 2, username: 'SicilianSlayer', avatar: 'SS', xp: 12890, streak: 12, level: 7, leagueZone: 'promote' },
  { rank: 3, username: 'DeepStockfishWasm', avatar: 'DS', xp: 11450, streak: 9, level: 6, leagueZone: 'promote' },
  { rank: 4, username: 'CaroKannKing', avatar: 'CK', xp: 9800, streak: 14, level: 6, leagueZone: 'promote' },
  { rank: 5, username: 'EndgameOracle', avatar: 'EO', xp: 8950, streak: 7, level: 5, leagueZone: 'promote' },
  { rank: 6, username: 'NimzoKnight', avatar: 'NK', xp: 8200, streak: 5, level: 5, leagueZone: 'safe' },
  { rank: 7, username: 'TacticsNinja', avatar: 'TN', xp: 7800, streak: 4, level: 5, leagueZone: 'safe' },
  { rank: 15, username: 'PawnPusher99', avatar: 'PP', xp: 5400, streak: 2, level: 3, leagueZone: 'safe' },
  { rank: 28, username: 'BlunderCheck', avatar: 'BC', xp: 2100, streak: 0, level: 2, leagueZone: 'relegate' },
  { rank: 29, username: 'RookLifter', avatar: 'RL', xp: 1850, streak: 0, level: 2, leagueZone: 'relegate' },
  { rank: 30, username: 'CheckmateGhost', avatar: 'CG', xp: 1200, streak: 0, level: 1, leagueZone: 'relegate' },
];

export default function LeaderboardView() {
  const { user } = useAuth();
  const reviewLogs = useLiveQuery(() => db.reviewLogs.toArray()) || [];
  const repertoires = useLiveQuery(() => db.repertoires.toArray()) || [];

  const currentUserData = useMemo(() => {
    let puzzleStreak = 0;
    if (typeof window !== 'undefined') {
      puzzleStreak = Number(localStorage.getItem('cc_puzzle_streak') || 0);
    }

    // Real XP: 25 XP per card reviewed + 100 XP per repertoire + 50 XP per puzzle streak
    const reviewXp = reviewLogs.length * 25;
    const repXp = repertoires.length * 100;
    const puzzleXp = puzzleStreak * 50;
    const totalXp = Math.max(150, reviewXp + repXp + puzzleXp);

    const level = Math.max(1, Math.floor(totalXp / 1000) + 1);
    const streak = Math.max(1, puzzleStreak || (reviewLogs.length > 0 ? 2 : 1));

    const username = user?.name || 'You (Guest)';
    const avatar = username.slice(0, 2).toUpperCase();
    const avatarUrl = user?.picture;

    return {
      rank: totalXp > 8000 ? 6 : totalXp > 5000 ? 14 : 18,
      username,
      avatar,
      avatarUrl,
      xp: totalXp,
      streak,
      level,
      leagueZone: (totalXp > 8500 ? 'promote' : 'safe') as 'promote' | 'safe' | 'relegate',
      isCurrentUser: true,
    };
  }, [user, reviewLogs, repertoires]);

  const leaderboardList = useMemo(() => {
    const list = [...PEER_PLAYERS, currentUserData];
    list.sort((a, b) => b.xp - a.xp);
    return list.map((item, index) => ({
      ...item,
      rank: index + 1,
    }));
  }, [currentUserData]);

  const userStanding = leaderboardList.find((u) => u.isCurrentUser) || currentUserData;

  return (
    <div className="w-full min-h-[calc(100dvh-3.5rem)] bg-canvas p-6 lg:p-8 space-y-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Banner */}
        <div className="rounded-2xl border border-fg/10 bg-surface p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div>
              <h2 className="font-narrow text-2xl font-bold text-fg">Weekly leaderboard</h2>
              <p className="mt-1 max-w-md text-xs text-fg-2">
                Preview: the other players listed are sample entries until community sync launches. Your own XP is real.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <span className="text-2xs text-fg-2 block font-medium">Your standing</span>
              <span className="text-lg font-bold text-fg tabular-nums">
                #{userStanding.rank} with {userStanding.xp.toLocaleString()} XP
              </span>
            </div>
          </div>
        </div>

        {/* Standings Table */}
        <div className="rounded-2xl border border-fg/[0.08] bg-surface overflow-hidden">
          <div className="p-4 border-b border-fg/5 flex items-center justify-between text-xs text-fg-2">
            <span className="font-semibold text-xs text-fg">Weekly standings</span>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-win font-medium">
                <ArrowUp size={13} weight="bold" /> Promotion (Top 5)
              </span>
              <span className="flex items-center gap-1.5 text-loss font-medium">
                <ArrowDown size={13} weight="bold" /> Relegation (Bottom 3)
              </span>
            </div>
          </div>

          <div className="divide-y divide-fg/[0.04]">
            {leaderboardList.map((player) => {
              return (
                <div
                  key={`${player.username}-${player.rank}`}
                  className={`flex items-center justify-between gap-3 px-3 py-3 sm:p-4 transition-colors duration-150 ${
                    player.isCurrentUser
                      ? 'bg-ink/10 ring-1 ring-inset ring-ink/20'
                      : 'hover:bg-fg/[0.02]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2 sm:gap-4">
                    {/* Rank badge */}
                    <div className="w-8 flex items-center justify-center font-bold text-sm">
                      {player.rank === 1 ? (
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-ink text-on-ink font-bold text-xs">
                          1
                        </span>
                      ) : player.rank === 2 ? (
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-ink text-on-ink font-bold text-xs">
                          2
                        </span>
                      ) : player.rank === 3 ? (
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-ink text-on-ink font-bold text-xs">
                          3
                        </span>
                      ) : (
                        <span className={`tabular-nums ${player.isCurrentUser ? 'text-ink' : 'text-fg-2'}`}>
                          #{player.rank}
                        </span>
                      )}
                    </div>

                    {/* Avatar */}
                    {player.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={player.avatarUrl}
                        alt={player.username}
                        className="h-9 w-9 rounded-xl object-cover border border-ink/30"
                      />
                    ) : (
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-fg/10 text-fg font-bold text-xs">
                        {player.avatar}
                      </div>
                    )}

                    {/* User info */}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`truncate text-sm font-bold ${player.isCurrentUser ? 'text-ink font-extrabold' : 'text-fg'}`}>
                          {player.username}
                        </span>
                        {player.isCurrentUser && (
                          <span className="rounded-md bg-ink/20 px-1.5 py-0.2 text-2xs font-bold text-ink">
                            YOU
                          </span>
                        )}
                      </div>
                      <span className="text-2xs text-fg-2 font-medium">
                        Level {player.level}
                      </span>
                    </div>
                  </div>

                  {/* XP & Streak */}
                  <div className="flex shrink-0 items-center gap-3 sm:gap-6">
                    <div className="flex items-center gap-1 text-warn text-xs font-bold tabular-nums">
                      <Fire size={14} weight="fill" />
                      <span>{player.streak}</span>
                    </div>

                    <div className="text-right tabular-nums font-bold text-sm text-fg sm:w-24">
                      {player.xp.toLocaleString()} <span className="text-xs text-fg-3 font-normal">XP</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
