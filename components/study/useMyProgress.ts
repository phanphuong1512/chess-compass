'use client';

import { useEffect, useState } from 'react';
import { parseAvatarChoice, type AvatarChoice, type PublicAvatar } from '@/lib/progress/identity';

/** The signed-in user's own leaderboard row (real reviews only). */
export interface MyProgress {
  name: string;
  avatar: PublicAvatar;
  /** The name the user typed, or null when the Google name is shown. */
  customName: string | null;
  googleName: string | null;
  avatarChoice: AvatarChoice;
  totalXp: number;
  weeklyXp: number;
  level: number;
  streak: number;
  /** Weekly rank among all players, or null. */
  rank: number | null;
}

function parse(d: unknown): MyProgress | null {
  if (!d || typeof d !== 'object') return null;
  const o = d as Record<string, unknown>;
  if (typeof o.name !== 'string' || typeof o.totalXp !== 'number' || typeof o.level !== 'number') return null;
  const av = o.avatar as Record<string, unknown> | undefined;
  const avatar: PublicAvatar =
    av?.kind === 'google' && typeof av.url === 'string'
      ? { kind: 'google', url: av.url }
      : av?.kind === 'animal' && parseAvatarChoice(av.id) && av.id !== 'google'
        ? { kind: 'animal', id: av.id as Exclude<AvatarChoice, 'google'> }
        : { kind: 'initial' };
  return {
    name: o.name,
    avatar,
    customName: typeof o.customName === 'string' ? o.customName : null,
    googleName: typeof o.googleName === 'string' ? o.googleName : null,
    avatarChoice: parseAvatarChoice(o.avatarChoice) ?? 'google',
    totalXp: o.totalXp,
    level: o.level,
    weeklyXp: typeof o.weeklyXp === 'number' ? o.weeklyXp : 0,
    streak: typeof o.streak === 'number' ? o.streak : 0,
    rank: typeof o.rank === 'number' ? o.rank : null,
  };
}

/** Fetches /api/leaderboard?me=1 whenever `key` changes (pass null when signed out). */
export function useMyProgress(key: unknown): MyProgress | null {
  const [me, setMe] = useState<MyProgress | null>(null);
  // A rename in Settings refetches, so the account card shows the new name at once.
  const [bump, setBump] = useState(0);
  useEffect(() => {
    const onRename = () => setBump((n) => n + 1);
    window.addEventListener('cc:leaderboard-name', onRename);
    return () => window.removeEventListener('cc:leaderboard-name', onRename);
  }, []);
  useEffect(() => {
    if (key === null || key === undefined || key === false) {
      setMe(null);
      return;
    }
    let alive = true;
    fetch('/api/leaderboard?me=1', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((body: { data?: unknown } | null) => {
        const p = parse(body?.data);
        if (alive && p) setMe(p);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [key, bump]);
  return me;
}
