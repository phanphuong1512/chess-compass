'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Trash2 } from 'lucide-react';
import { fetchCloudEval } from '@/lib/api/lichess';
import { formatPv, formatReach, quickClassify, type CloudPv, type QuickClass } from '@/lib/chess/graphMoveInfo';
import { ClassificationIcon } from '@/components/icons/MoveClassificationIcons';

/** Cloud eval per FEN for this visit; null = Lichess has none. */
const evalCache = new Map<string, Promise<CloudPv | null>>();
const resolvedEvalCache = new Map<string, CloudPv | null>();
function cloudPv(fen: string): Promise<CloudPv | null> {
  let p = evalCache.get(fen);
  if (!p) {
    p = fetchCloudEval(fen, 1)
      .then((r) => r?.pvs?.[0] ?? null)
      .catch(() => null)
      .then((pv) => {
        resolvedEvalCache.set(fen, pv);
        return pv;
      });
    evalCache.set(fen, p);
  }
  return p;
}

type EvalView = { text: string; cls: QuickClass | null };

function buildEvalView(before: CloudPv | null, after: CloudPv | null, info: GraphMoveInfo): EvalView | null {
  if (!after) return null;
  return { text: formatPv(after), cls: before ? quickClassify(before, after, info.uci, info.isWhite) : null };
}

function readCachedEval(info: GraphMoveInfo): EvalView | 'loading' | null {
  if (!resolvedEvalCache.has(info.fenAfter)) return 'loading';
  const after = resolvedEvalCache.get(info.fenAfter) ?? null;
  if (!after) return null;
  if (!resolvedEvalCache.has(info.fenBefore)) return 'loading';
  const before = resolvedEvalCache.get(info.fenBefore) ?? null;
  return buildEvalView(before, after, info);
}

export interface GraphMoveInfo {
  label: string;
  fenBefore: string;
  fenAfter: string;
  uci: string;
  isWhite: boolean;
  /** Chance (0..1) of reaching the position after the move, from game frequencies; undefined when unknown. */
  reach?: number;
}

type Anchor = { x: number; y: number };

function useClamp(anchor: Anchor, ref: React.RefObject<HTMLDivElement | null>, below = true) {
  const [pos, setPos] = useState<Anchor>(anchor);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const x = Math.min(Math.max(8, anchor.x), window.innerWidth - w - 8);
    let y = below ? anchor.y : anchor.y - h;
    if (y + h > window.innerHeight - 8) y = anchor.y - h - 8;
    setPos({ x, y: Math.max(8, y) });
  }, [anchor.x, anchor.y, ref, below]);
  return pos;
}

/** Hover card: the move, its estimated probability and Stockfish evaluation. */
export function GraphMoveHoverCard({ info, anchor }: { info: GraphMoveInfo; anchor: Anchor }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const pos = useClamp(anchor, ref, false);
  const [ev, setEv] = useState<EvalView | 'loading' | null>(() => readCachedEval(info));

  useEffect(() => {
    const cached = readCachedEval(info);
    if (cached !== 'loading') {
      setEv(cached);
      return;
    }
    let alive = true;
    setEv('loading');
    Promise.all([cloudPv(info.fenBefore), cloudPv(info.fenAfter)]).then(([before, after]) => {
      if (!alive) return;
      setEv(buildEvalView(before, after, info));
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [info.fenBefore, info.fenAfter, info.uci, info.isWhite]);

  return createPortal(
    <div
      ref={ref}
      role="tooltip"
      className="pointer-events-none fixed z-[150] w-60 rounded-xl border border-line bg-raised px-3.5 py-3 shadow-lg"
      style={{ left: pos.x, top: pos.y }}
    >
      <p className="text-sm font-bold tabular-nums text-fg">{info.label}</p>
      <dl className="mt-1.5 space-y-1 text-xs">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-fg-2">{t('Estimated probability')}</dt>
          <dd className="font-semibold tabular-nums text-fg">{info.reach === undefined ? '—' : formatReach(info.reach)}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-fg-2">{t('Stockfish evaluation')}</dt>
          <dd className="flex items-center gap-1.5 font-semibold tabular-nums text-fg">
            {ev === 'loading' ? <span className="text-fg-3">…</span> : ev === null ? <span className="text-fg-3" title={t('No cloud evaluation for this position')}>—</span> : (
              <>
                {ev.text}
                {ev.cls && <ClassificationIcon classification={ev.cls} size={16} />}
              </>
            )}
          </dd>
        </div>
      </dl>
    </div>,
    document.body
  );
}

/** Right-click menu: copy the position's FEN, or delete the move and everything after it. */
export function GraphMoveMenu({
  info,
  anchor,
  onClose,
  onDelete,
}: {
  info: GraphMoveInfo;
  anchor: Anchor;
  onClose: () => void;
  onDelete?: () => void;
}) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const pos = useClamp(anchor, ref);
  const [copied, setCopied] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const onClose = () => closeRef.current();
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onClose, true);
    ref.current?.querySelector<HTMLButtonElement>('button')?.focus();
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onClose, true);
    };
  }, []);

  const item = 'flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm transition-colors';
  return createPortal(
    <div ref={ref} role="menu" aria-label={info.label} className="fixed z-[150] w-56 rounded-xl border border-line bg-raised p-1 shadow-lg" style={{ left: pos.x, top: pos.y }}>
      <p className="border-b border-line px-3 pb-2 pt-1.5 text-sm font-bold tabular-nums text-fg">{info.label}</p>
      <div className="pt-1">
        <button
          type="button"
          role="menuitem"
          className={`${item} text-fg hover:bg-fg/[0.06]`}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(info.fenAfter);
              setCopied(true);
              window.setTimeout(onClose, 700);
            } catch {
              onClose();
            }
          }}
        >
          {copied ? <Check className="h-4 w-4 text-win" aria-hidden="true" /> : <Copy className="h-4 w-4 text-fg-3" aria-hidden="true" />}
          {copied ? t('Copied') : t('Copy position')}
        </button>
        {onDelete && (
          <button
            type="button"
            role="menuitem"
            className={`${item} ${confirm ? 'bg-loss/10 font-semibold text-loss' : 'text-loss hover:bg-loss/10'}`}
            onClick={() => {
              if (!confirm) return setConfirm(true);
              onClose();
              onDelete();
            }}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            {confirm ? t('Delete this move and all after it?') : t('Delete moves')}
          </button>
        )}
      </div>
    </div>,
    document.body
  );
}
