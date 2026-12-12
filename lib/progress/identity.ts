/**
 * Who a player is on the leaderboard: their Google name and picture by default, or a name
 * they typed and an animal avatar they picked instead.
 */
import { NAME_ADJECTIVES, NAME_NOUNS } from './xp';

export const ANIMAL_AVATARS = ['cat', 'dog', 'rabbit', 'bird', 'squirrel', 'turtle', 'fish', 'snail'] as const;
export type AnimalAvatar = (typeof ANIMAL_AVATARS)[number];

/** Stored in users.avatar: NULL means the Google picture, else an animal id. */
export type AvatarChoice = 'google' | AnimalAvatar;

export type PublicAvatar = { kind: 'google'; url: string } | { kind: 'animal'; id: AnimalAvatar } | { kind: 'initial' };

export function parseAvatarChoice(raw: unknown): AvatarChoice | null {
  if (raw === 'google') return 'google';
  return typeof raw === 'string' && (ANIMAL_AVATARS as readonly string[]).includes(raw) ? (raw as AnimalAvatar) : null;
}

const GENERATED = new RegExp(`^(${NAME_ADJECTIVES.join('|')})(${NAME_NOUNS.join('|')})\\d{3}$`);

/** True for names the app once gave out at random ("QuietBishop427"), which now give way to the Google name. */
export function isGeneratedName(name: string): boolean {
  return GENERATED.test(name);
}

/** Only https pictures from Google's image host are shown. */
export function safePicture(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && u.hostname.endsWith('.googleusercontent.com') ? url : null;
  } catch {
    return null;
  }
}

/** The name the user typed, unless it is an old random one; then the Google name. */
export function publicName(custom: string | null | undefined, googleName: string | null | undefined): string {
  if (custom && !isGeneratedName(custom)) return custom;
  const g = googleName?.trim();
  return g || custom || 'Player';
}

export function publicAvatar(stored: string | null | undefined, picture: string | null | undefined): PublicAvatar {
  const choice = parseAvatarChoice(stored);
  if (choice && choice !== 'google') return { kind: 'animal', id: choice };
  const url = safePicture(picture);
  return url ? { kind: 'google', url } : { kind: 'initial' };
}

/** Typed public name: 2-30 letters (any script), digits, spaces, "_", "-" or ".". */
export function validPublicName(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const name = raw.trim().replace(/\s+/g, ' ');
  return /^[\p{L}\p{M}\p{N} _.-]{2,30}$/u.test(name) ? name : null;
}
