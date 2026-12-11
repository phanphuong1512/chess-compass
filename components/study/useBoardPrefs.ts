'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  BOARD_COORDS_KEY,
  BOARD_PREFS_EVENT,
  BOARD_THEME_KEY,
  boardThemeById,
  parseCoords,
} from '@/lib/board/prefs';

export interface BoardPrefs {
  themeId: string;
  coordinates: boolean;
}

function read(): BoardPrefs {
  try {
    return {
      themeId: boardThemeById(localStorage.getItem(BOARD_THEME_KEY)).id,
      coordinates: parseCoords(localStorage.getItem(BOARD_COORDS_KEY)),
    };
  } catch {
    return { themeId: 'default', coordinates: true };
  }
}

function applyTheme(id: string) {
  const s = document.documentElement.style;
  const theme = boardThemeById(id);
  if (theme.id === 'default') {
    s.removeProperty('--board-light');
    s.removeProperty('--board-dark');
  } else {
    s.setProperty('--board-light', theme.light);
    s.setProperty('--board-dark', theme.dark);
  }
}

/** Device-only board look; every board on the page follows a change at once. */
export function useBoardPrefs(): [BoardPrefs, (next: Partial<BoardPrefs>) => void] {
  const [prefs, setPrefs] = useState<BoardPrefs>({ themeId: 'default', coordinates: true });
  useEffect(() => {
    const sync = () => setPrefs(read());
    sync();
    window.addEventListener(BOARD_PREFS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(BOARD_PREFS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  const update = useCallback((next: Partial<BoardPrefs>) => {
    try {
      if (next.themeId !== undefined) {
        localStorage.setItem(BOARD_THEME_KEY, next.themeId);
        applyTheme(next.themeId);
      }
      if (next.coordinates !== undefined) localStorage.setItem(BOARD_COORDS_KEY, next.coordinates ? '1' : '0');
    } catch {}
    window.dispatchEvent(new Event(BOARD_PREFS_EVENT));
  }, []);
  return [prefs, update];
}
