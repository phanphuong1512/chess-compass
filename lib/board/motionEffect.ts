import type { MotionEffect } from './prefs';

/**
 * Landing touches for the styled motion settings, played on the piece element chessground
 * renders. They use the individual `scale`/`rotate`/`translate` properties, which stack on top
 * of chessground's own `transform` positioning instead of fighting it.
 */

type CgPiece = HTMLElement & { cgKey?: string };

/** Piece letter on a square of a FEN placement field ("rnbqkbnr/..."), or '' when empty. */
export function pieceOn(placement: string, square: string): string {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]);
  const rows = placement.split(' ')[0].split('/');
  const row = rows[8 - rank];
  if (!row || file < 0 || file > 7) return '';
  let col = 0;
  for (const ch of row) {
    if (/\d/.test(ch)) col += Number(ch);
    else {
      if (col === file) return ch;
      col += 1;
    }
    if (col > file) return '';
  }
  return '';
}

const countPieces = (placement: string) => placement.split(' ')[0].replace(/[^a-zA-Z]/g, '').length;

/** What changed between two placements on `dest`: a new piece landed there, and whether a piece left the board. */
export function landingOn(prev: string, next: string, dest: string): { landed: boolean; captured: boolean } {
  const now = pieceOn(next, dest);
  const landed = now !== '' && now !== pieceOn(prev, dest);
  return { landed, captured: countPieces(next) < countPieces(prev) };
}

const LANDING: Record<Exclude<MotionEffect, 'none'>, { frames: Keyframe[]; ms: number; easing: string }> = {
  lift: {
    frames: [{ scale: '1.12' }, { scale: '0.97', offset: 0.6 }, { scale: '1' }],
    ms: 220,
    easing: 'ease-out',
  },
  bounce: {
    frames: [
      { scale: '1.12 0.84', translate: '0 6%' },
      { scale: '0.92 1.1', translate: '0 -9%', offset: 0.4 },
      { scale: '1.04 0.97', translate: '0 1%', offset: 0.72 },
      { scale: '1', translate: '0 0' },
    ],
    ms: 360,
    easing: 'ease-out',
  },
  impact: {
    frames: [{ scale: '1.28' }, { scale: '0.9', offset: 0.45 }, { scale: '1' }],
    ms: 170,
    easing: 'cubic-bezier(.2,.9,.3,1)',
  },
  swoop: {
    frames: [
      { rotate: '-14deg', scale: '1.1' },
      { rotate: '5deg', scale: '0.98', offset: 0.55 },
      { rotate: '0deg', scale: '1' },
    ],
    ms: 300,
    easing: 'ease-out',
  },
};

const BURST: Record<Exclude<MotionEffect, 'none'>, { color: string; to: string; ms: number }> = {
  lift: { color: 'rgba(255,255,255,0.55)', to: '1.5', ms: 420 },
  bounce: { color: 'rgba(250,204,21,0.7)', to: '1.7', ms: 380 },
  impact: { color: 'rgba(239,68,68,0.75)', to: '1.9', ms: 300 },
  swoop: { color: 'rgba(56,189,248,0.7)', to: '1.8', ms: 420 },
};

function findPiece(root: HTMLElement, dest: string): CgPiece | null {
  for (const el of root.querySelectorAll('piece')) {
    const p = el as CgPiece;
    if (p.cgKey === dest && !p.classList.contains('ghost') && !p.classList.contains('fading')) return p;
  }
  return null;
}

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Waits for the glide to the square to finish, then plays the style's landing (and capture burst). */
export function playLanding(root: HTMLElement, dest: string, effect: MotionEffect, captured: boolean, maxWaitMs: number) {
  if (effect === 'none' || reducedMotion()) return;
  const started = performance.now();
  const tick = () => {
    const piece = findPiece(root, dest);
    if (piece && piece.classList.contains('anim') && performance.now() - started < maxWaitMs + 120) {
      requestAnimationFrame(tick);
      return;
    }
    if (!piece) return;
    const landing = LANDING[effect];
    piece.animate?.(landing.frames, { duration: landing.ms, easing: landing.easing });
    if (!captured) return;
    const burst = BURST[effect];
    const ring = document.createElement('div');
    ring.setAttribute('aria-hidden', 'true');
    ring.className = 'cc-capture-burst';
    ring.style.width = piece.style.width || `${piece.offsetWidth}px`;
    ring.style.height = piece.style.height || `${piece.offsetHeight}px`;
    ring.style.transform = piece.style.transform;
    ring.style.setProperty('--burst', burst.color);
    piece.parentElement?.appendChild(ring);
    const a = ring.animate?.(
      [
        { scale: '0.6', opacity: 1 },
        { scale: burst.to, opacity: 0 },
      ],
      { duration: burst.ms, easing: 'ease-out' }
    );
    if (a) a.onfinish = () => ring.remove();
    else ring.remove();
    if (effect === 'impact') {
      const board = root.querySelector('cg-container') as HTMLElement | null;
      board?.animate?.(
        [{ translate: '0 0' }, { translate: '2px 1px' }, { translate: '-2px -1px' }, { translate: '1px 0' }, { translate: '0 0' }],
        { duration: 180 }
      );
    }
  };
  requestAnimationFrame(tick);
}
