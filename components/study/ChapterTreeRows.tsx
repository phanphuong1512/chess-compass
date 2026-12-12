'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, Crown, Folder, FolderOpen, GraduationCap, GripVertical, MoreVertical, Pencil, Trash2 } from 'lucide-react';
import type { RepertoireEdge } from '@/types/chess';
import { fenToNodeId } from '@/lib/chess/dag';
import type { RepertoireLine } from '@/lib/chess/repertoireTree';
import { sidebarBranches, type SidebarBranch } from '@/lib/chess/sidebarBranches';
import {
  ROOT_KEY,
  applySiblingOrder,
  folderKey,
  moveSibling,
  moveToFolder,
  removeFolder,
  renameFolder,
  type ChapterFolder,
  type Side,
  type TreePrefs,
} from '@/lib/chess/chapterTreePrefs';
import { ChessKingIcon } from '@/components/icons/ChessPieceIcons';
import { usePopover } from './usePopover';

interface Props {
  repertoireId: string;
  color: Side;
  lines: RepertoireLine[];
  allEdges: RepertoireEdge[];
  moveHistory: RepertoireEdge[];
  prefs: TreePrefs;
  onPrefs: (next: TreePrefs) => void;
  /** Folder whose name should open for editing (a folder just made). */
  renameFolderId?: string | null;
  onRenameFolderDone?: () => void;
  onSelectLine: (line: RepertoireLine) => void;
  onTrain: (nodeIds: string[], side: Side, title: string) => void;
  onDeleteEdge?: (edge: RepertoireEdge) => void;
}

type Drag = { key: string; container: string; topLevel: boolean };

/**
 * The chapters panel's tree: chapter folders, then main branches that open onto their own branches,
 * down to single lines. Rows can be dragged among their siblings (top-level branches also into and out
 * of folders), renamed, trained from a chosen side, or removed.
 */
export default function ChapterTreeRows({
  repertoireId,
  color,
  lines,
  allEdges,
  moveHistory,
  prefs,
  onPrefs,
  renameFolderId,
  onRenameFolderDone,
  onSelectLine,
  onTrain,
  onDeleteEdge,
}: Props) {
  const { t } = useI18n();
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [renaming, setRenaming] = useState<string | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [over, setOver] = useState<string | null>(null);

  useEffect(() => {
    if (!renameFolderId) return;
    setRenaming(folderKey(renameFolderId));
    setOpen((s) => new Set(s).add(folderKey(renameFolderId)));
  }, [renameFolderId]);

  const toggle = (key: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(key)) n.delete(key);
      else n.add(key);
      return n;
    });

  const historySans = useMemo(() => moveHistory.map((e) => e.san), [moveHistory]);
  const onPath = (line: RepertoireLine, fromPly: number) =>
    historySans.length > fromPly && historySans.every((san, i) => line.moves[i]?.san === san);

  const edgeAt = (line: RepertoireLine, ply: number) => {
    const m = line.moves[ply];
    if (!m) return null;
    const from = fenToNodeId(m.fromFen);
    return allEdges.find((e) => e.repertoireId === repertoireId && e.fromNodeId === from && e.san === m.san) ?? null;
  };

  const nodeIdsOf = (ls: RepertoireLine[]) => {
    const ids = new Set<string>();
    for (const l of ls) for (const m of l.moves) ids.add(fenToNodeId(m.toFen));
    return [...ids];
  };

  const roots = useMemo(() => sidebarBranches(lines), [lines]);
  const rootItems = roots.map((b) => ({ b, key: `${ROOT_KEY}::${b.id}` }));
  const folderIds = new Set(prefs.folders.map((f) => f.id));
  const containerOf = (key: string) => (prefs.folderOf[key] && folderIds.has(prefs.folderOf[key]) ? folderKey(prefs.folderOf[key]) : ROOT_KEY);

  /** Drops `drag` onto the row `target` that sits in `container`. */
  const dropOnRow = (target: string, container: string, siblings: string[]) => {
    if (!drag || drag.key === target) return;
    let next = prefs;
    if (drag.container !== container) {
      if (!drag.topLevel) return;
      next = moveToFolder(next, drag.key, container === ROOT_KEY ? null : container.slice('folder:'.length));
      siblings = [...siblings, drag.key];
    }
    next = { ...next, order: { ...next.order, [container]: moveSibling(siblings, drag.key, target) } };
    onPrefs(next);
  };

  const dropTarget = (key: string, container: string, siblings: string[], accepts: boolean) => ({
    onDragOver: (e: React.DragEvent) => {
      if (!accepts) return;
      e.preventDefault();
      e.stopPropagation();
      setOver(key);
    },
    onDragLeave: () => setOver((o) => (o === key ? null : o)),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      dropOnRow(key, container, siblings);
      setDrag(null);
      setOver(null);
    },
  });

  const renderBranch = (branch: SidebarBranch, key: string, container: string, siblings: string[], level: number): React.ReactNode => {
    const single = branch.lines.length === 1;
    const children = single ? [] : sidebarBranches(branch.lines, branch.fullName);
    const stuck = !single && children.length === 1 && children[0].lines.length === branch.lines.length;
    const isOpen = open.has(key);
    const active = branch.lines.some((l) => onPath(l, branch.startPly));
    const title = prefs.names[key] ?? null;
    const side = prefs.side[key] ?? color;
    const edge = edgeAt(branch.lines[0], branch.startPly);
    const label = title ?? (branch.name ? `${branch.label} ${branch.name}` : branch.label);
    const topLevel = level === 0;
    const accepts = !!drag && drag.key !== key && (drag.container === container || (drag.topLevel && topLevel));
    const childBranches: SidebarBranch[] = stuck
      ? branch.lines.map((l, i) => ({
          id: `${l.id}|line${i}`,
          label: l.title || l.moves.slice(branch.startPly, branch.startPly + 3).map((m) => m.san).join(' '),
          name: null,
          fullName: branch.fullName,
          startPly: branch.startPly,
          lines: [l],
        }))
      : children;
    // Only the deepest row on the current line gets the filled highlight; an open parent above it
    // keeps just the accent text, so the two rows never merge into one block.
    const childActive = !single && isOpen && childBranches.some((c) => c.lines.some((l) => onPath(l, c.startPly)));
    return (
      <div key={key} {...dropTarget(key, container, siblings, accepts)}>
        <Row
          level={level}
          active={active && !childActive}
          onPath={active && childActive}
          kind={single ? 'line' : 'branch'}
          open={isOpen}
          count={branch.lines.length}
          label={label}
          moves={title ? branch.label : null}
          side={side}
          sideChanged={side !== color}
          renaming={renaming === key}
          dropHint={over === key && accepts}
          onToggle={() => {
            if (!single) toggle(key);
            onSelectLine(branch.lines[0]);
          }}
          onDragStart={() => setDrag({ key, container, topLevel })}
          onDragEnd={() => {
            setDrag(null);
            setOver(null);
          }}
          onRename={(name) => {
            const names = { ...prefs.names };
            if (name.trim() && name.trim() !== label) names[key] = name.trim().slice(0, 60);
            else if (!name.trim()) delete names[key];
            onPrefs({ ...prefs, names });
            setRenaming(null);
          }}
          onStartRename={() => setRenaming(key)}
          onCancelRename={() => setRenaming(null)}
          onSide={(s) => {
            const sides = { ...prefs.side };
            if (s === color) delete sides[key];
            else sides[key] = s;
            onPrefs({ ...prefs, side: sides });
          }}
          onTrain={() => onTrain(nodeIdsOf(branch.lines), side, label)}
          onRemove={edge && onDeleteEdge ? () => onDeleteEdge(edge) : undefined}
        />
        {!single && isOpen && (
          <div className="ml-3.5 mt-0.5 space-y-0.5 border-l border-fg/[0.06] pl-1">{renderList(childBranches, key, level + 1)}</div>
        )}
      </div>
    );
  };

  /** Branches below one parent, in the saved order. */
  const renderList = (branches: SidebarBranch[], parentKey: string, level: number) => {
    const ordered = applySiblingOrder(branches.map((b) => ({ b, key: `${parentKey}::${b.id}` })), prefs.order[parentKey]);
    const siblings = ordered.map((o) => o.key);
    return ordered.map(({ b, key }) => renderBranch(b, key, parentKey, siblings, level));
  };

  // Top level: folders and the branches not in a folder, in one saved order.
  type TopItem = { key: string; folder?: ChapterFolder; b?: SidebarBranch };
  const top: TopItem[] = [
    ...prefs.folders.map((f) => ({ key: folderKey(f.id), folder: f })),
    ...rootItems.filter((r) => containerOf(r.key) === ROOT_KEY),
  ];
  const orderedTop = applySiblingOrder(top, prefs.order[ROOT_KEY]);
  const topKeys = orderedTop.map((o) => o.key);

  return (
    <div className="space-y-0.5">
      {orderedTop.map((item) => {
        if (item.b) return renderBranch(item.b, item.key, ROOT_KEY, topKeys, 0);
        const folder = item.folder!;
        const fKey = item.key;
        const inside = applySiblingOrder(rootItems.filter((r) => containerOf(r.key) === fKey), prefs.order[fKey]);
        const insideKeys = inside.map((o) => o.key);
        const isOpen = open.has(fKey);
        const lineCount = inside.reduce((n, r) => n + r.b.lines.length, 0);
        // A folder takes top-level branches dropped on it, and reorders among top-level rows.
        const accepts = !!drag && drag.key !== fKey && (drag.container === ROOT_KEY || drag.topLevel);
        return (
          <div
            key={fKey}
            onDragOver={(e) => {
              if (!accepts) return;
              e.preventDefault();
              setOver(fKey);
            }}
            onDragLeave={() => setOver((o) => (o === fKey ? null : o))}
            onDrop={(e) => {
              e.preventDefault();
              if (drag && drag.key !== fKey) {
                if (drag.key.startsWith('folder:')) onPrefs({ ...prefs, order: { ...prefs.order, [ROOT_KEY]: moveSibling(topKeys, drag.key, fKey) } });
                else if (drag.topLevel) {
                  onPrefs(moveToFolder(prefs, drag.key, folder.id));
                  setOpen((s) => new Set(s).add(fKey));
                }
              }
              setDrag(null);
              setOver(null);
            }}
          >
            <Row
              level={0}
              active={false}
              kind="folder"
              open={isOpen}
              count={lineCount}
              label={folder.name}
              moves={null}
              side={color}
              sideChanged={false}
              renaming={renaming === fKey}
              dropHint={over === fKey && accepts}
              onToggle={() => toggle(fKey)}
              onDragStart={() => setDrag({ key: fKey, container: ROOT_KEY, topLevel: false })}
              onDragEnd={() => {
                setDrag(null);
                setOver(null);
              }}
              onRename={(name) => {
                onPrefs(renameFolder(prefs, folder.id, name));
                setRenaming(null);
                onRenameFolderDone?.();
              }}
              onStartRename={() => setRenaming(fKey)}
              onCancelRename={() => {
                setRenaming(null);
                onRenameFolderDone?.();
              }}
              onRemove={() => onPrefs(removeFolder(prefs, folder.id))}
              removeLabel={t('Remove folder')}
            />
            {isOpen && (
              <div className="ml-3.5 space-y-0.5 border-l border-fg/[0.06] pl-1">
                {inside.length === 0 ? (
                  <p className="px-2 py-1.5 text-2xs text-fg-3">{t('Drag lines here')}</p>
                ) : (
                  inside.map(({ b, key }) => renderBranch(b, key, fKey, insideKeys, 0))
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

interface RowProps {
  level: number;
  active: boolean;
  onPath?: boolean;
  kind: 'folder' | 'branch' | 'line';
  open: boolean;
  count: number;
  label: string;
  /** Moves shown after a custom name. */
  moves: string | null;
  side: Side;
  sideChanged: boolean;
  renaming: boolean;
  dropHint: boolean;
  onToggle: () => void;
  onDragStart: () => void;
  onDragEnd: () => void;
  onRename: (name: string) => void;
  onStartRename: () => void;
  onCancelRename: () => void;
  onSide?: (s: Side) => void;
  onTrain?: () => void;
  onRemove?: () => void;
  removeLabel?: string;
}

function Row(p: RowProps) {
  const { t } = useI18n();
  const menu = usePopover();
  const [confirm, setConfirm] = useState(false);
  const [draft, setDraft] = useState(p.label);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (p.renaming) {
      setDraft(p.label);
      requestAnimationFrame(() => inputRef.current?.select());
    }
  }, [p.renaming, p.label]);
  useEffect(() => {
    if (!menu.open) setConfirm(false);
  }, [menu.open]);

  const size = p.level === 0 ? 'text-xs' : 'text-2xs';
  return (
    <div
      className={`group/row relative flex items-center gap-0.5 rounded-lg pr-0.5 transition-colors ${
        p.dropHint ? 'bg-ink/10 ring-1 ring-inset ring-ink' : p.active ? 'bg-ink/15 text-ink' : p.onPath ? 'text-ink hover:bg-fg/[0.06]' : 'text-fg hover:bg-fg/[0.06]'
      }`}
    >
      <span
        draggable
        onDragStart={(e) => {
          e.dataTransfer.effectAllowed = 'move';
          p.onDragStart();
        }}
        onDragEnd={p.onDragEnd}
        title={t('Drag to reorder')}
        aria-hidden="true"
        className="flex h-7 w-4 shrink-0 cursor-grab items-center justify-center text-fg-3 opacity-0 transition-opacity active:cursor-grabbing group-hover/row:opacity-100"
      >
        <GripVertical className="h-3.5 w-3.5" />
      </span>

      {p.renaming ? (
        <form
          className="min-w-0 flex-1 py-0.5"
          onSubmit={(e) => {
            e.preventDefault();
            p.onRename(draft);
          }}
        >
          <input
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => p.onRename(draft)}
            onKeyDown={(e) => e.key === 'Escape' && p.onCancelRename()}
            maxLength={60}
            aria-label={t('Rename')}
            className={`w-full rounded-md border border-ink bg-canvas px-1.5 py-1 text-fg outline-none ${size}`}
          />
        </form>
      ) : (
        <button
          type="button"
          aria-expanded={p.kind !== 'line' ? p.open : undefined}
          onClick={p.onToggle}
          className={`flex min-w-0 flex-1 items-center gap-1.5 py-1.5 text-left ${size} ${p.active || p.onPath ? 'font-semibold' : ''}`}
        >
          {p.kind === 'folder' ? (
            p.open ? (
              <FolderOpen className="h-3.5 w-3.5 shrink-0 text-ink" aria-hidden="true" />
            ) : (
              <Folder className="h-3.5 w-3.5 shrink-0 text-fg-3" aria-hidden="true" />
            )
          ) : p.kind === 'branch' ? (
            <ChevronRight className={`h-3.5 w-3.5 shrink-0 text-fg-3 transition-transform ${p.open ? 'rotate-90 text-ink' : ''}`} aria-hidden="true" />
          ) : (
            <span className="w-3.5 shrink-0" aria-hidden="true" />
          )}
          <span className="min-w-0 truncate tabular-nums">{p.label}</span>
          {p.moves && <span className="shrink-0 truncate font-normal tabular-nums text-fg-3">{p.moves}</span>}
          {p.sideChanged && (
            <span className="shrink-0" title={p.side === 'white' ? t('Played as White') : t('Played as Black')}>
              <ChessKingIcon color={p.side} size={12} />
            </span>
          )}
        </button>
      )}

      {p.kind !== 'line' && !p.renaming && <span className="shrink-0 px-1 text-2xs font-normal tabular-nums text-fg-3">{p.count}</span>}

      <div ref={menu.rootRef} className="relative shrink-0">
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={menu.open}
          aria-label={t('More actions')}
          onClick={() => menu.setOpen(!menu.open)}
          className={`rounded-md p-1 text-fg-3 transition-opacity hover:bg-fg/10 hover:text-fg focus-visible:opacity-100 ${
            menu.open ? 'opacity-100' : 'opacity-0 group-hover/row:opacity-100'
          }`}
        >
          <MoreVertical className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        {menu.open && (
          <div role="menu" className="absolute right-0 top-full z-30 mt-1 w-52 rounded-xl border border-line bg-raised p-1 shadow-lg">
            {p.onSide && (
              <div className="flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-xs text-fg">
                <Crown className="h-3.5 w-3.5 shrink-0 text-fg-3" aria-hidden="true" />
                <span className="flex-1">{t('Play as')}</span>
                <SideSwitch side={p.side} onChange={p.onSide} />
              </div>
            )}
            {p.onTrain && (
              <button type="button" role="menuitem" onClick={() => { menu.setOpen(false); p.onTrain?.(); }} className="flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-xs text-fg hover:bg-fg/5">
                <GraduationCap className="h-3.5 w-3.5 shrink-0 text-fg-3" aria-hidden="true" />
                {t('Learn mode')}
              </button>
            )}
            <button type="button" role="menuitem" onClick={() => { menu.setOpen(false); p.onStartRename(); }} className="flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-xs text-fg hover:bg-fg/5">
              <Pencil className="h-3.5 w-3.5 shrink-0 text-fg-3" aria-hidden="true" />
              {t('Rename')}
            </button>
            {p.onRemove && <div className="my-1 h-px bg-line" role="separator" />}
            {p.onRemove && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  if (!confirm && p.kind !== 'folder') return setConfirm(true);
                  menu.setOpen(false);
                  p.onRemove?.();
                }}
                className={`flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-xs ${confirm ? 'bg-loss/10 font-semibold text-loss' : 'text-loss hover:bg-loss/10'}`}
              >
                <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {p.kind === 'folder' ? (p.removeLabel ?? t('Remove')) : confirm ? (p.kind === 'branch' ? t('Remove {n} lines?', { n: p.count }) : t('Remove this line?')) : t('Remove')}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** Two-position switch, white king or black king, like the light/dark toggle. */
function SideSwitch({ side, onChange }: { side: Side; onChange: (s: Side) => void }) {
  const { t } = useI18n();
  const black = side === 'black';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={black}
      aria-label={black ? t('Played as Black') : t('Played as White')}
      onClick={() => onChange(black ? 'white' : 'black')}
      className="relative inline-flex h-6 w-[2.875rem] shrink-0 items-center rounded-full border border-line-strong bg-sunken p-0.5 transition-colors"
    >
      <span className={`absolute left-0.5 top-0.5 h-[1.125rem] w-[1.125rem] rounded-full bg-raised ring-1 ring-line transition-transform duration-200 ${black ? 'translate-x-[1.375rem]' : ''}`} aria-hidden="true" />
      <span className="relative z-10 flex w-full justify-between px-[0.25rem]" aria-hidden="true">
        <span className={black ? 'opacity-40' : ''}><ChessKingIcon color="white" size={11} /></span>
        <span className={black ? '' : 'opacity-40'}><ChessKingIcon color="black" size={11} /></span>
      </span>
    </button>
  );
}
