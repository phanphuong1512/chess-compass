/** "Caro-Kann Defense: Advance Variation, Short Variation" → "Caro-Kann Defense". */
export function openingFamily(name: string): string {
  return name.split(':')[0].trim();
}

/** Lichess puzzle angle for an opening family: "King's Indian Defense" → "Kings_Indian_Defense". */
export function puzzleOpeningKey(family: string): string {
  return family
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’.]/g, '')
    .trim()
    .replace(/\s+/g, '_');
}

/** Accepted puzzle opening keys (the API route validates with this). */
export const PUZZLE_OPENING_KEY = /^[A-Za-z][A-Za-z_-]{2,60}$/;
