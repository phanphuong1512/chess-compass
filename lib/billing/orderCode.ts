/** Order codes: our prefix plus 8 characters a bank will not mangle (no 0/O, 1/I). */
export const ORDER_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const ORDER_CODE_RANDOM_LENGTH = 8;

/** A new order code from a cryptographic RNG; no user id or time inside. */
export function generateOrderCode(prefix: string, randomBytes: (n: number) => Uint8Array = cryptoBytes): string {
  // 256 is a multiple of 32 (the alphabet size), so a byte modulo 32 is unbiased.
  const bytes = randomBytes(ORDER_CODE_RANDOM_LENGTH);
  let out = prefix;
  for (let i = 0; i < ORDER_CODE_RANDOM_LENGTH; i++) out += ORDER_CODE_ALPHABET[bytes[i] % ORDER_CODE_ALPHABET.length];
  return out;
}

function cryptoBytes(n: number): Uint8Array {
  const b = new Uint8Array(n);
  globalThis.crypto.getRandomValues(b);
  return b;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Finds our order code in a bank transfer's fields. Banks add their own text around it and may
 * lower-case it, so the text is upper-cased and the code is looked for anywhere, bounded by
 * characters that cannot belong to a code (so it is never read out of a longer word). Returns
 * null for anything else, such as another project's code on the shared account.
 */
export function extractOrderCode(prefix: string, ...fields: Array<string | null | undefined>): string | null {
  const text = fields.filter((f): f is string => typeof f === 'string' && f.length > 0).join(' ').toUpperCase();
  const re = new RegExp(`(?:^|[^A-Z0-9])(${escapeRegExp(prefix)}[${ORDER_CODE_ALPHABET}]{${ORDER_CODE_RANDOM_LENGTH}})(?![A-Z0-9])`);
  const m = re.exec(text);
  return m ? m[1] : null;
}
