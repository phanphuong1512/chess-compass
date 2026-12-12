'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  BOARD_COORDS_KEY,
  BOARD_PREFS_EVENT,
  BOARD_THEME_KEY,
  DEFAULT_MOTION,
  MOTION_KEY,
  PIECE_SET_KEY,
  boardThemeById,
  motionStyleById,
  parseCoords,
  pieceSetById,
} from '@/lib/board/prefs';

export interface BoardPrefs {
  themeId: string;
  coordinates: boolean;
  pieceSet: string;
  motion: string;
}

const DEFAULTS: BoardPrefs = { themeId: 'default', coordinates: true, pieceSet: 'cburnett', motion: DEFAULT_MOTION };

function read(): BoardPrefs {
  try {
    return {
      themeId: boardThemeById(localStorage.getItem(BOARD_THEME_KEY)).id,
      coordinates: parseCoords(localStorage.getItem(BOARD_COORDS_KEY)),
      pieceSet: pieceSetById(localStorage.getItem(PIECE_SET_KEY)).id,
      motion: motionStyleById(localStorage.getItem(MOTION_KEY)).id,
    };
  } catch {
    return DEFAULTS;
  }
}

function applyPieceSet(id: string) {
  const set = pieceSetById(id);
  if (set.id === 'cburnett') document.documentElement.removeAttribute('data-pieces');
  else document.documentElement.setAttribute('data-pieces', set.id);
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
  const [prefs, setPrefs] = useState<BoardPrefs>(DEFAULTS);
  useEffect(() => {
    const sync = () => {
      const next = read();
      applyPieceSet(next.pieceSet);
      setPrefs(next);
    };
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
      if (next.pieceSet !== undefined) {
        localStorage.setItem(PIECE_SET_KEY, next.pieceSet);
        applyPieceSet(next.pieceSet);
      }
      if (next.motion !== undefined) localStorage.setItem(MOTION_KEY, next.motion);
    } catch {}
    window.dispatchEvent(new Event(BOARD_PREFS_EVENT));
  }, []);
  return [prefs, update];
}
