'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const DELAY = 350;
const GAP = 6;
const SELECTOR = 'button, a[href], [role="button"], [role="switch"], [role="tab"]';

/** A control whose only content is an icon (no visible text), with the words that say what it does. */
function iconOnlyLabel(el: HTMLElement): string | null {
  if ((el.innerText ?? el.textContent ?? '').trim()) return null;
  const label = el.getAttribute('aria-label') || el.dataset.ccTitle || el.getAttribute('title');
  return label?.trim() || null;
}

/**
 * Shows a small label above any icon-only button on hover or keyboard focus, read from its
 * aria-label or title, so every icon says what it does. Mounted once for the whole app.
 * The native title is set aside while the label is shown, so the two never appear together.
 */
export default function IconButtonTips() {
  const [tip, setTip] = useState<{ text: string; x: number; y: number; below: boolean } | null>(null);
  const current = useRef<HTMLElement | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    const restore = () => {
      const el = current.current;
      if (el?.dataset.ccTitle !== undefined) {
        el.setAttribute('title', el.dataset.ccTitle);
        delete el.dataset.ccTitle;
      }
      current.current = null;
    };
    const hide = () => {
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = null;
      restore();
      setTip(null);
    };
    const show = (el: HTMLElement, delay: number) => {
      if (current.current === el) return;
      hide();
      const text = iconOnlyLabel(el);
      if (!text || el.closest('[data-no-tip]')) return;
      current.current = el;
      const title = el.getAttribute('title');
      if (title !== null) {
        el.dataset.ccTitle = title;
        el.removeAttribute('title');
      }
      timer.current = window.setTimeout(() => {
        if (current.current !== el || !el.isConnected) return;
        const r = el.getBoundingClientRect();
        const below = r.top < 40;
        setTip({ text, x: r.left + r.width / 2, y: below ? r.bottom + GAP : r.top - GAP, below });
      }, delay);
    };
    const onOver = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const el = (e.target as Element | null)?.closest?.(SELECTOR) as HTMLElement | null;
      if (el) show(el, DELAY);
      else if (current.current) hide();
    };
    const onOut = (e: PointerEvent) => {
      const to = e.relatedTarget as Node | null;
      if (current.current && (!to || !current.current.contains(to))) hide();
    };
    const onFocus = (e: FocusEvent) => {
      const el = (e.target as Element | null)?.closest?.(SELECTOR) as HTMLElement | null;
      if (el && el.matches(':focus-visible')) show(el, 0);
    };
    document.addEventListener('pointerover', onOver);
    document.addEventListener('pointerout', onOut);
    document.addEventListener('pointerdown', hide, true);
    document.addEventListener('focusin', onFocus);
    document.addEventListener('focusout', hide);
    document.addEventListener('keydown', hide);
    window.addEventListener('scroll', hide, true);
    return () => {
      hide();
      document.removeEventListener('pointerover', onOver);
      document.removeEventListener('pointerout', onOut);
      document.removeEventListener('pointerdown', hide, true);
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('focusout', hide);
      document.removeEventListener('keydown', hide);
      window.removeEventListener('scroll', hide, true);
    };
  }, []);

  if (!tip) return null;
  return createPortal(
    <div
      role="tooltip"
      className="pointer-events-none fixed z-[200] max-w-[16rem] rounded-md border border-line bg-raised px-2 py-1 text-2xs font-medium text-fg shadow-lg"
      style={{
        left: Math.min(Math.max(tip.x, 8 + 64), window.innerWidth - 8 - 64),
        top: tip.y,
        transform: `translate(-50%, ${tip.below ? '0' : '-100%'})`,
      }}
    >
      {tip.text}
    </div>,
    document.body
  );
}
