/** Sizes (px) of the repertoire workspace panels the user can drag, with their limits. */
export interface PanelSizes {
  left: number;
  right: number;
  dock: number;
}

export const PANEL_DEFAULTS: PanelSizes = { left: 246, right: 430, dock: 196 };
export const PANEL_LIMITS: Record<keyof PanelSizes, [number, number]> = {
  left: [200, 420],
  right: [340, 640],
  dock: [120, 480],
};
export const PANEL_SIZES_KEY = 'cc_panel_sizes';

export function clampPanel(key: keyof PanelSizes, px: number): number {
  const [lo, hi] = PANEL_LIMITS[key];
  return Math.round(Math.min(hi, Math.max(lo, px)));
}

export function parsePanelSizes(raw: string | null): PanelSizes {
  const out = { ...PANEL_DEFAULTS };
  if (!raw) return out;
  try {
    const data: unknown = JSON.parse(raw);
    if (data && typeof data === 'object') {
      for (const k of Object.keys(PANEL_DEFAULTS) as (keyof PanelSizes)[]) {
        const v = (data as Record<string, unknown>)[k];
        if (typeof v === 'number' && Number.isFinite(v)) out[k] = clampPanel(k, v);
      }
    }
  } catch {
    // keep defaults
  }
  return out;
}
