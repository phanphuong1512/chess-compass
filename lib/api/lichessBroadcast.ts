import { LocalizedError } from '@/lib/i18n';

/**
 * Lichess broadcasts (official over-the-board events relayed on lichess.org) as a source of
 * games. A link names either a whole tournament or one round; the games of every round are used.
 */

export type BroadcastRef = { kind: 'tour' | 'round'; id: string };

const ID = /^[A-Za-z0-9]{8}$/;

/**
 * Reads a broadcast link:
 * `lichess.org/broadcast/{tour-slug}/{tourId}` names a tournament,
 * `lichess.org/broadcast/{tour-slug}/{round-slug}/{roundId}` names a round.
 * A bare 8-character id is taken as a tournament id. Anything else is null.
 */
export function parseBroadcastUrl(input: string): BroadcastRef | null {
  const s = input.trim();
  if (ID.test(s)) return { kind: 'tour', id: s };
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
  } catch {
    return null;
  }
  if (!/^(www\.)?lichess\.org$/i.test(url.hostname)) return null;
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts[0] !== 'broadcast') return null;
  const rest = parts.slice(1);
  if (rest.length === 2 && ID.test(rest[1])) return { kind: 'tour', id: rest[1] };
  if (rest.length >= 3 && ID.test(rest[2])) return { kind: 'round', id: rest[2] };
  return null;
}

/** The event name from a PGN's first `[Event "…"]` tag, or null. */
export function eventNameOf(pgn: string): string | null {
  const m = pgn.match(/\[Event\s+"([^"]+)"\]/);
  return m ? m[1] : null;
}

type FetchLike = (url: string) => Promise<{ ok: boolean; status: number; json(): Promise<unknown>; text(): Promise<string> }>;

/** Downloads the PGN of every round of the broadcast the link names. */
export async function fetchBroadcastPgn(ref: BroadcastRef, fetchImpl: FetchLike = fetch): Promise<string> {
  let tourId = ref.id;
  if (ref.kind === 'round') {
    const res = await fetchImpl(`https://lichess.org/api/broadcast/-/-/${ref.id}`);
    if (!res.ok) throw new LocalizedError('Lichess could not find this broadcast (HTTP {status}).', { status: res.status });
    const data = (await res.json()) as { tour?: { id?: unknown } };
    if (typeof data.tour?.id !== 'string') throw new LocalizedError('Lichess could not find this broadcast (HTTP {status}).', { status: 404 });
    tourId = data.tour.id;
  }
  const res = await fetchImpl(`https://lichess.org/api/broadcast/${tourId}.pgn`);
  if (!res.ok) throw new LocalizedError('Lichess could not find this broadcast (HTTP {status}).', { status: res.status });
  return res.text();
}
