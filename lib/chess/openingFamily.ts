import type { ChessColor, Repertoire } from '@/types/chess';

interface FamilyRule {
  key: string;
  canonicalName: string;
  test: (baseLower: string, fullLower: string) => boolean;
}

const KNOWN_FAMILIES: FamilyRule[] = [
  {
    key: 'caro-kann',
    canonicalName: 'Caro-Kann Defense',
    test: (b, f) => /\bcaro[-\s]?kann?\b/.test(b) || /\bcaro[-\s]?kann?\b/.test(f),
  },
  {
    key: 'english',
    canonicalName: 'English Opening',
    test: (b, f) => b.includes('english') || f.startsWith('english'),
  },
  {
    key: 'sicilian',
    canonicalName: 'Sicilian Defense',
    test: (b, f) => b.includes('sicilian') || f.startsWith('sicilian'),
  },
  {
    key: 'french',
    canonicalName: 'French Defense',
    test: (b, f) => b.includes('french') || f.startsWith('french'),
  },
  {
    key: 'queens-gambit',
    canonicalName: "Queen's Gambit",
    test: (b, f) =>
      b.includes("queen's gambit") ||
      b.includes('queens gambit') ||
      /\bqg[da]?\b/.test(b) ||
      f.startsWith("queen's gambit"),
  },
  {
    key: 'kings-indian',
    canonicalName: "King's Indian Defense",
    test: (b, f) =>
      b.includes("king's indian") ||
      b.includes('kings indian') ||
      f.startsWith("king's indian"),
  },
  {
    key: 'nimzo-indian',
    canonicalName: 'Nimzo-Indian Defense',
    test: (b, f) =>
      b.includes('nimzo-indian') ||
      b.includes('nimzo indian') ||
      f.startsWith('nimzo'),
  },
  {
    key: 'queens-indian',
    canonicalName: "Queen's Indian Defense",
    test: (b, f) =>
      b.includes("queen's indian") ||
      b.includes('queens indian') ||
      f.startsWith("queen's indian"),
  },
  {
    key: 'slav',
    canonicalName: 'Slav Defense',
    test: (b, f) =>
      b.includes('semi-slav') ||
      b.includes('slav') ||
      f.startsWith('semi-slav') ||
      f.startsWith('slav'),
  },
  {
    key: 'italian',
    canonicalName: 'Italian Game',
    test: (b, f) =>
      b.includes('italian') ||
      b.includes('giuoco') ||
      f.startsWith('italian') ||
      f.startsWith('giuoco'),
  },
  {
    key: 'ruy-lopez',
    canonicalName: 'Ruy Lopez',
    test: (b, f) =>
      b.includes('ruy lopez') ||
      b.includes('spanish') ||
      f.startsWith('ruy lopez'),
  },
  {
    key: 'london',
    canonicalName: 'London System',
    test: (b, f) => b.includes('london') || f.startsWith('london'),
  },
  {
    key: 'catalan',
    canonicalName: 'Catalan Opening',
    test: (b, f) => b.includes('catalan') || f.startsWith('catalan'),
  },
  {
    key: 'vienna',
    canonicalName: 'Vienna Game',
    test: (b, f) => b.includes('vienna') || f.startsWith('vienna'),
  },
  {
    key: 'scotch',
    canonicalName: 'Scotch Game',
    test: (b, f) => b.includes('scotch') || f.startsWith('scotch'),
  },
  {
    key: 'scandinavian',
    canonicalName: 'Scandinavian Defense',
    test: (b, f) => b.includes('scandinavian') || f.startsWith('scandinavian'),
  },
  {
    key: 'grunfeld',
    canonicalName: 'Grünfeld Defense',
    test: (b, f) =>
      b.includes('grünfeld') ||
      b.includes('grunfeld') ||
      f.startsWith('grünfeld') ||
      f.startsWith('grunfeld'),
  },
  {
    key: 'pirc-modern',
    canonicalName: 'Pirc / Modern Defense',
    test: (b) =>
      b.includes('pirc') ||
      b.includes('modern defense') ||
      b.includes('modern defence'),
  },
  {
    key: 'petrov',
    canonicalName: "Petrov's Defense",
    test: (b, f) =>
      b.includes('petrov') ||
      b.includes('petroff') ||
      f.startsWith('petrov'),
  },
  {
    key: 'alekhine',
    canonicalName: "Alekhine's Defense",
    test: (b, f) => b.includes('alekhine') || f.startsWith('alekhine'),
  },
  {
    key: 'benoni',
    canonicalName: 'Benoni Defense',
    test: (b, f) => b.includes('benoni') || f.startsWith('benoni'),
  },
  {
    key: 'dutch',
    canonicalName: 'Dutch Defense',
    test: (b, f) => b.includes('dutch') || f.startsWith('dutch'),
  },
  {
    key: 'reti',
    canonicalName: 'Réti Opening',
    test: (b, f) => /\br[eé]ti\b/.test(b) || /^r[eé]ti\b/.test(f),
  },
];

function stripSubtitle(name: string): string {
  const trimmed = name.trim();
  const split = trimmed.split(/\s*(?::|—|–|\s+-\s+)\s*/);
  return (split[0] || trimmed).trim();
}

/**
 * Normalizes an opening name or variation course title to its root family key so
 * sub-variations (e.g. "Caro-Kann: Botvinnik", "Caro-Kann: Tartakower") group
 * cleanly into one root opening repertoire with sub-variations as chapters.
 */
export function normalizeOpeningFamilyKey(name: string): string {
  const fullLower = name.trim().toLowerCase().replace(/\s+/g, ' ');
  const baseLower = stripSubtitle(name).toLowerCase().replace(/\s+/g, ' ');

  for (const rule of KNOWN_FAMILIES) {
    if (rule.test(baseLower, fullLower)) {
      return rule.key;
    }
  }

  return baseLower
    .replace(/\b(opening|defense|defence|system|game|variation|repertoire)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Returns the clean root opening name for a known opening family, preserving
 * custom names that do not match a recognized opening family.
 */
export function canonicalOpeningFamilyName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return trimmed;
  const fullLower = trimmed.toLowerCase().replace(/\s+/g, ' ');
  const baseLower = stripSubtitle(trimmed).toLowerCase().replace(/\s+/g, ' ');

  for (const rule of KNOWN_FAMILIES) {
    if (rule.test(baseLower, fullLower)) {
      return rule.canonicalName;
    }
  }

  return trimmed;
}

function compareFamilyPrimary(a: Repertoire, b: Repertoire): number {
  const aHasSub = /[:—–]/.test(a.name) ? 1 : 0;
  const bHasSub = /[:—–]/.test(b.name) ? 1 : 0;
  if (aHasSub !== bHasSub) return aHasSub - bHasSub;
  if (a.name.length !== b.name.length) return a.name.length - b.name.length;
  return a.createdAt - b.createdAt;
}

/**
 * Finds an existing repertoire with the same colour and opening family so newly
 * added library courses or variations merge into chapters of one repertoire.
 */
export function findMatchingFamilyRepertoire(
  repertoires: Repertoire[],
  name: string,
  color: ChessColor
): Repertoire | null {
  const targetKey = normalizeOpeningFamilyKey(name);
  if (!targetKey) return null;

  const matches = repertoires.filter(
    (r) => r.color === color && normalizeOpeningFamilyKey(r.name) === targetKey
  );
  if (matches.length === 0) return null;

  matches.sort(compareFamilyPrimary);
  return matches[0];
}

export interface DuplicateFamilyGroup {
  key: string;
  color: ChessColor;
  primary: Repertoire;
  duplicates: Repertoire[];
}

/**
 * Returns any groups of 2+ repertoires that share the same colour and opening family
 * so the dashboard can offer a one-click merge into chapters of one repertoire.
 */
export function findDuplicateFamilyGroups(
  repertoires: Repertoire[]
): DuplicateFamilyGroup[] {
  const buckets = new Map<string, { color: ChessColor; key: string; items: Repertoire[] }>();

  for (const rep of repertoires) {
    const key = normalizeOpeningFamilyKey(rep.name);
    if (!key) continue;
    const bucketKey = `${rep.color}:${key}`;
    const bucket = buckets.get(bucketKey);
    if (bucket) {
      bucket.items.push(rep);
    } else {
      buckets.set(bucketKey, { color: rep.color, key, items: [rep] });
    }
  }

  const groups: DuplicateFamilyGroup[] = [];
  for (const bucket of buckets.values()) {
    if (bucket.items.length < 2) continue;
    const sorted = [...bucket.items].sort(compareFamilyPrimary);
    groups.push({
      key: bucket.key,
      color: bucket.color,
      primary: sorted[0],
      duplicates: sorted.slice(1),
    });
  }

  return groups;
}
