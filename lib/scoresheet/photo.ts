import { LocalizedError } from '@/lib/i18n';
import type { SheetRow } from './resolve';
import { MAX_IMAGE_CHARS } from './reading';
import { handlePremiumRequired } from '@/lib/billing/premiumEvents';

/* Browser side of the photo reader: shrink and turn the picture, send it, explain what went wrong. */

const MAX_SIDE = 1600;

/** The photo as a small JPEG data URL, turned by `quarterTurns` × 90° clockwise. */
export async function preparePhoto(file: Blob, quarterTurns = 0): Promise<string> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new LocalizedError('This picture cannot be opened. Use a JPEG or PNG photo.');
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  const sideways = quarterTurns % 2 === 1;
  canvas.width = sideways ? h : w;
  canvas.height = sideways ? w : h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new LocalizedError('This picture cannot be opened. Use a JPEG or PNG photo.');
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((quarterTurns * Math.PI) / 2);
  ctx.drawImage(bitmap, -w / 2, -h / 2, w, h);
  bitmap.close();
  for (const quality of [0.85, 0.7, 0.5]) {
    const url = canvas.toDataURL('image/jpeg', quality);
    if (url.length <= MAX_IMAGE_CHARS) return url;
  }
  throw new LocalizedError('This picture cannot be opened. Use a JPEG or PNG photo.');
}

/** The text of every cell, or null when the upgrade dialog was opened instead. */
export async function readSheet(images: string[], signal: AbortSignal): Promise<SheetRow[] | null> {
  let res: Response;
  try {
    res = await fetch('/api/scoresheet', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ images }),
      signal,
    });
  } catch {
    throw new LocalizedError('The photo reader did not answer. Try again, or type the moves.');
  }
  if (await handlePremiumRequired(res)) return null;
  if (res.status === 401) throw new LocalizedError('Sign in to read a photo.');
  if (res.status === 422) throw new LocalizedError('No moves were found in this photo. Take it from straight above, in good light, with the whole table in view.');
  if (res.status === 429) throw new LocalizedError('You have read many sheets today. Try again tomorrow, or type the moves.');
  const body: unknown = res.ok ? await res.json().catch(() => null) : null;
  const rows = (body as { data?: { rows?: SheetRow[] } } | null)?.data?.rows;
  if (!Array.isArray(rows)) throw new LocalizedError('The photo reader did not answer. Try again, or type the moves.');
  return rows;
}
