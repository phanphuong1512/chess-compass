import type { SheetRow } from './resolve';

/* What the photo reader is asked and how its answer becomes rows. The reader only copies; `resolveSheet` decides the moves. */

export const SHEET_MODEL = '@cf/google/gemma-4-26b-a4b-it';
/** Pages of one game sent in one request. */
export const MAX_SHEET_IMAGES = 2;
/** Characters of one image as a data URL: about 1 MB of picture. */
export const MAX_IMAGE_CHARS = 1_400_000;
const MAX_ROWS = 160;

const PROMPT = `This is a photo of a handwritten chess scoresheet. Each numbered row has White's move and then Black's move. Sheets often have two blocks side by side (for example rows 1-40 and 41-80): read the left block first.
Copy exactly what is written in each cell, letter by letter, even when the move looks illegal. Do not correct, complete or invent moves. Piece letters may be English (K Q R B N) or Vietnamese (V H X T M): keep the letter that is written.
Use "" for an empty cell and "?" for writing you cannot read. Set "struck" to true when the row is crossed out. Stop after the last row that has writing. Do not include names.
Reply with JSON only: {"rows":[{"n":1,"w":"e4","b":"c5","struck":false}]}`;

export function readerRequest(images: string[]) {
  return {
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: images.length > 1 ? `${PROMPT}\nThe photos are pages of one game, in order.` : PROMPT },
          ...images.map((url) => ({ type: 'image_url', image_url: { url } })),
        ],
      },
    ],
    temperature: 0,
    chat_template_kwargs: { enable_thinking: false },
    max_completion_tokens: 4000,
  };
}

export function validImages(body: unknown): string[] | null {
  const images = (body as { images?: unknown } | null)?.images;
  if (!Array.isArray(images) || images.length < 1 || images.length > MAX_SHEET_IMAGES) return null;
  const ok = (v: unknown): v is string => typeof v === 'string' && v.length <= MAX_IMAGE_CHARS && /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/]/.test(v);
  return images.every(ok) ? images : null;
}

/** The reader's text as rows in playing order; null when it holds no moves. */
export function rowsFromReader(answer: unknown): SheetRow[] | null {
  const out = answer as { response?: unknown; choices?: Array<{ message?: { content?: unknown } }> } | null;
  const content = out?.choices?.[0]?.message?.content ?? out?.response;
  let text = typeof content === 'string' ? content : JSON.stringify(content ?? '');
  text = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    // Cut off in the middle of a long sheet: keep the complete rows.
    try {
      parsed = JSON.parse(`${text.slice(0, text.lastIndexOf('}') + 1)}]}`);
    } catch {
      return null;
    }
  }
  const list = (parsed as { rows?: unknown }).rows;
  if (!Array.isArray(list)) return null;
  const cell = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, 12) : '');
  const rows = list
    .slice(0, MAX_ROWS)
    .filter((r): r is Record<string, unknown> => Boolean(r) && typeof r === 'object')
    .map((r, i) => ({ n: typeof r.n === 'number' && r.n > 0 ? r.n : i + 1, w: cell(r.w), b: cell(r.b), struck: r.struck === true }));
  // Two blocks read row by row arrive as 1, 41, 2, 42: put them in order, unless numbers repeat (a second page that starts at 1).
  if (new Set(rows.map((r) => r.n)).size === rows.length) rows.sort((a, b) => a.n - b.n);
  const kept = rows.filter((r) => r.w || r.b).map(({ w, b, struck }) => ({ w: w === '?' ? '' : w, b: b === '?' ? '' : b, ...(struck ? { struck } : {}) }));
  return kept.some((r) => r.w || r.b) ? kept : null;
}
