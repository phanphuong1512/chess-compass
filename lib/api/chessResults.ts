import { LocalizedError } from '@/lib/i18n';
import type { ImportedGame } from '@/types/chess';
import { gamesFromPgnText } from '@/lib/chess/pgnGames';

/*
 * chess-results.com game search. The site is an ASP.NET form without an API: load the page, send its hidden
 * fields back with the search, get a PGN file. The server side is used by app/api/chess-results only.
 */

const SEARCH_URL = 'https://chess-results.com/PartieSuche.aspx?lan=1';
const TIMEOUT_MS = 20_000;

export interface PlayerQuery {
  fideId: string;
  lastName: string;
  firstName: string;
}

/** What the user typed as a search: digits are a FIDE ID, "Last, First" splits, one word is a last name. */
export function parsePlayerQuery(input: unknown): PlayerQuery | null {
  if (typeof input !== 'string') return null;
  // The site lists players without accents and finds nothing for "Lê".
  const s = input.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/\s+/g, ' ').trim();
  if (/^\d{4,10}$/.test(s)) return { fideId: s, lastName: '', firstName: '' };
  if (s.length < 2 || s.length > 80 || !/^[\p{L}' .,-]+$/u.test(s)) return null;
  if (s.includes(',')) {
    const [last, ...rest] = s.split(',');
    return last.trim().length < 2 ? null : { fideId: '', lastName: last.trim(), firstName: rest.join(' ').trim() };
  }
  // The family name comes first, as Vietnamese names and chess-results itself have it.
  const [last, ...rest] = s.split(' ');
  return { fideId: '', lastName: last, firstName: rest.join(' ') };
}

export function hiddenFields(html: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const tag of html.match(/<input[^>]*type="hidden"[^>]*>/gi) ?? []) {
    const name = tag.match(/name="([^"]+)"/)?.[1];
    if (name?.startsWith('__')) out[name] = (tag.match(/value="([^"]*)"/)?.[1] ?? '').replace(/&amp;/g, '&').replace(/&#43;/g, '+');
  }
  return out;
}

/** Server only. The PGN answer as it arrives (streamed on), or null when the site did not answer with a file. */
export async function searchChessResults(q: PlayerQuery): Promise<Response | null> {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  const page = await fetch(SEARCH_URL, { signal });
  // The site hands out servers (s1, s2 …): the form goes back to the one that made it, and nowhere else.
  const host = new URL(page.url || SEARCH_URL).hostname;
  if (!page.ok || !(host === 'chess-results.com' || host.endsWith('.chess-results.com'))) return null;
  const fields = hiddenFields(await page.text());
  if (!fields.__VIEWSTATE) return null;
  const f = (name: string) => `ctl00$P1$${name}`;
  const body = new URLSearchParams({
    ...fields,
    [f('txt_nachname')]: q.lastName,
    [f('txt_vorname')]: q.firstName,
    [f('Txt_FideID')]: q.fideId,
    [f('combo_spielerfarbe')]: '-',
    [f('combo_ergebnis')]: '-',
    [f('combo_anzahl_zeilen')]: '2',
    [f('cb_DownLoadPGN')]: 'Download as PGN-File',
  });
  const res = await fetch(page.url || SEARCH_URL, { method: 'POST', body, signal });
  return res.ok && /attachment/i.test(res.headers.get('content-disposition') ?? '') ? res : null;
}

/** Browser: finished games of a player on chess-results.com. Throws LocalizedError. */
export async function fetchChessResultsGames(query: string): Promise<ImportedGame[]> {
  if (!parsePlayerQuery(query)) throw new LocalizedError('Type a full name (family name first) or a FIDE ID.');
  const search = async (q: string) => {
    let res: Response;
    try {
      res = await fetch(`/api/chess-results?q=${encodeURIComponent(q)}`);
    } catch {
      throw new LocalizedError('chess-results.com did not answer. Try again in a minute.');
    }
    if (res.status === 401) throw new LocalizedError('Sign in to search chess-results.com.');
    if (!res.ok) throw new LocalizedError('chess-results.com did not answer. Try again in a minute.');
    return gamesFromPgnText(await res.text());
  };
  const name = query.trim().replace(/\s+/g, ' ');
  let games = await search(name);
  // "Magnus Carlsen": the given name may have come first.
  const cut = name.lastIndexOf(' ');
  if (!games.length && cut > 0 && !name.includes(',')) games = await search(`${name.slice(cut + 1)}, ${name.slice(0, cut)}`);
  if (!games.length) throw new LocalizedError('No games found. Not every tournament uploads its games; a FIDE ID often finds more than a name.');
  // The same game keeps one id in every search, whatever its place in the file.
  return games.map((g) => ({ ...g, id: g.id.replace(/-\d+$/, '') }));
}
