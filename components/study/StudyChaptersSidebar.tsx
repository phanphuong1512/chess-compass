'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  ChevronRight,
  GraduationCap,
  PanelLeftClose,
  Trash2,
  Bookmark,
  Layers,
  Crosshair,
} from 'lucide-react';
import type { Repertoire, RepertoireEdge } from '@/types/chess';
import { STARTING_FEN, fenToNodeId } from '@/lib/chess/dag';
import { extractRepertoireLines, type RepertoireLine } from '@/lib/chess/repertoireTree';
import type { GapPathStep } from '@/lib/chess/chessbookBuilder';

interface CustomStudyBookmark {
  id: string;
  title: string;
  fen: string;
  kind: 'chapter' | 'position';
  path: GapPathStep[];
  createdAt: number;
}

interface ChapterGroup {
  id: string;
  /** Move the group's lines branch on; null for the main line group. */
  san: string | null;
  lines: RepertoireLine[];
}

interface StudyChaptersSidebarProps {
  repertoire: Repertoire;
  allEdges: RepertoireEdge[];
  repertoireLines: RepertoireLine[];
  currentFen: string;
  moveHistory: RepertoireEdge[];
  onSelectLine: (line: RepertoireLine) => void;
  onJumpToPath: (path: GapPathStep[], targetFen: string) => void;
  onStartTraining: (filterNodeIds?: string[]) => void;
  onCollapse?: () => void;
}

export default function StudyChaptersSidebar({
  repertoire,
  allEdges,
  repertoireLines,
  currentFen,
  moveHistory,
  onSelectLine,
  onJumpToPath,
  onStartTraining,
  onCollapse,
}: StudyChaptersSidebarProps) {
  const { t, tp } = useI18n();
  const groupTitle = (g: ChapterGroup) => (g.san ? t('After {move}', { move: g.san }) : t('Main line'));
  const storageKey = `cc_study_bookmarks_${repertoire.id}`;
  const [bookmarks, setBookmarks] = useState<CustomStudyBookmark[]>([]);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(
    () => new Set(['fundamentals'])
  );
  const [addingKind, setAddingKind] = useState<'chapter' | 'position' | null>(null);
  const [draftTitle, setDraftTitle] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setBookmarks(parsed);
      } else {
        setBookmarks([]);
      }
    } catch {
      setBookmarks([]);
    }
  }, [storageKey]);

  const saveBookmarks = (next: CustomStudyBookmark[]) => {
    setBookmarks(next);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {}
    }
  };

  // Group repertoireLines cleanly into ChessFlare-style Chapter groups ("Fundamentals", "Responses after Nc6", ...)
  const chapterGroups = useMemo((): ChapterGroup[] => {
    if (repertoireLines.length === 0) return [];

    const groups = new Map<string, ChapterGroup>();
    const mainLineGroup: ChapterGroup = {
      id: 'fundamentals',
      san: null,
      lines: [],
    };
    groups.set('fundamentals', mainLineGroup);

    const branchPlyIdx = repertoire.color === 'white' ? 1 : 2;

    for (let idx = 0; idx < repertoireLines.length; idx++) {
      const line = repertoireLines[idx];
      if (idx === 0 || line.moves.length <= branchPlyIdx) {
        mainLineGroup.lines.push(line);
        continue;
      }

      const keyMove = line.moves[branchPlyIdx];
      const key = `resp_${keyMove.san}`;
      let group = groups.get(key);
      if (!group) {
        group = {
          id: key,
          san: keyMove.san,
          lines: [],
        };
        groups.set(key, group);
      }
      group.lines.push(line);
    }

    return Array.from(groups.values()).filter((g) => g.lines.length > 0);
  }, [repertoireLines, repertoire.color]);

  const toggleGroup = (id: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSaveDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addingKind) return;
    const title =
      draftTitle.trim() ||
      (addingKind === 'chapter'
        ? t('Chapter {n}', { n: bookmarks.length + 1 })
        : t('Position after {n} half-moves', { n: moveHistory.length }));

    // Reconstruct path from moveHistory
    const path: GapPathStep[] = [];
    // Fallback walk using allEdges + currentFen via onJumpToPath caller or simple step reconstruction
    // Walk from STARTING_FEN applying moveHistory SANs so fromFen/toFen are 100% exact
    try {
      const { Chess } = require('chess.js') as typeof import('chess.js');
      const c = new Chess();
      for (const edge of moveHistory) {
        const before = c.fen();
        const mv = c.move(edge.san);
        if (!mv) break;
        path.push({
          fromFen: before,
          toFen: c.fen(),
          san: mv.san,
          uci: edge.uci,
        });
      }
    } catch {}

    const item: CustomStudyBookmark = {
      id: `bm_${Date.now()}`,
      title,
      fen: currentFen,
      kind: addingKind,
      path,
      createdAt: Date.now(),
    };
    saveBookmarks([...bookmarks, item]);
    setDraftTitle('');
    setAddingKind(null);
  };

  const currentNodeId = fenToNodeId(currentFen);

  const handleSelectBookmark = (bm: CustomStudyBookmark) => {
    onJumpToPath(bm.path, bm.fen);
  };

  const handleDeleteBookmark = (id: string) => {
    saveBookmarks(bookmarks.filter((b) => b.id !== id));
  };

  const handleTrainGroup = (group: ChapterGroup) => {
    const nodeIds = new Set<string>();
    for (const line of group.lines) {
      for (const m of line.moves) {
        nodeIds.add(fenToNodeId(m.toFen));
      }
    }
    onStartTraining(Array.from(nodeIds));
  };

  return (
    <aside className="flex flex-col h-full bg-surface border-r border-fg/[0.08] select-none">
      {/* Header: Repertoire Name + Count + Collapse */}
      <div className="px-3.5 pt-3.5 pb-2.5 flex items-center justify-between gap-2 border-b border-fg/[0.06]">
        <div className="min-w-0">
          <h2 className="text-sm font-extrabold text-fg truncate">
            {repertoire.name}
          </h2>
          <p className="text-2xs text-fg-2">
            {tp(chapterGroups.length, '{n} chapter', '{n} chapters')} · {tp(repertoireLines.length, '{n} line', '{n} lines')}
          </p>
        </div>
        {onCollapse && (
          <button
            type="button"
            onClick={onCollapse}
            className="p-1.5 rounded-lg text-fg-2 hover:text-fg hover:bg-fg/10 transition-colors cursor-pointer shrink-0"
            title={t('Collapse chapters panel')}
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Action Buttons: + Chapter | + Position (ChessFlare StudyPanel) */}
      <div className="px-3 py-2.5 grid grid-cols-2 gap-2 border-b border-fg/[0.06]">
        <button
          type="button"
          onClick={() => {
            setAddingKind('chapter');
            setDraftTitle('');
          }}
          className="flex items-center justify-center gap-1 rounded-lg bg-ink hover:bg-ink text-on-ink font-extrabold text-xs py-1.5 px-2 transition-colors cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5 stroke-[2.75]" />
          <span>{t('Chapter')}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setAddingKind('position');
            setDraftTitle('');
          }}
          className="flex items-center justify-center gap-1 rounded-lg border border-fg/15 bg-fg/5 hover:bg-fg/10 text-fg font-bold text-xs py-1.5 px-2 transition-colors cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{t('Position')}</span>
        </button>
      </div>

      {/* Inline Draft Input for + Chapter / + Position */}
      {addingKind && (
        <form
          onSubmit={handleSaveDraft}
          className="px-3 py-2 bg-ink/10 border-b border-ink/30 space-y-1.5"
        >
          <p className="text-2xs font-bold text-ink">
            {addingKind === 'chapter' ? t('Save the current board as a chapter') : t('Save the current board as a position')}
          </p>
          <div className="flex gap-1.5">
            <input
              type="text"
              autoFocus
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              placeholder={
                addingKind === 'chapter' ? t('Chapter name…') : t('Position name…')
              }
              className="flex-1 min-w-0 rounded-md border border-fg/15 bg-canvas px-2 py-1 text-xs text-fg outline-none focus:border-ink"
            />
            <button
              type="submit"
              className="rounded-md bg-ink text-on-ink font-bold text-xs px-2.5 py-1 cursor-pointer"
            >
              {t('Add')}
            </button>
            <button
              type="button"
              onClick={() => setAddingKind(null)}
              aria-label={t('Cancel')}
              className="rounded-md bg-fg/5 text-fg-2 hover:text-fg text-xs px-2 py-1 cursor-pointer"
            >
              ×
            </button>
          </div>
        </form>
      )}

      {/* Scrollable Chapter Tree */}
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
        {/* Saved Custom Bookmarks */}
        {bookmarks.map((bm) => {
          const isCurrent = fenToNodeId(bm.fen) === currentNodeId;
          return (
            <div
              key={bm.id}
              onClick={() => handleSelectBookmark(bm)}
              className={`group flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs cursor-pointer transition-colors ${
                isCurrent
                  ? 'bg-ink/20 border border-ink/40 text-ink font-bold'
                  : 'text-fg hover:bg-fg/[0.06]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {bm.kind === 'chapter' ? (
                  <Bookmark className="h-3.5 w-3.5 text-ink shrink-0" />
                ) : (
                  <Crosshair className="h-3.5 w-3.5 text-ink shrink-0" />
                )}
                <span className="truncate">{bm.title}</span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteBookmark(bm.id);
                }}
                className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-loss/20 text-fg-3 hover:text-loss transition-opacity cursor-pointer"
                title={t('Remove bookmark')}
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          );
        })}

        {/* Auto-grouped Study Chapters */}
        {chapterGroups.length === 0 ? (
          <div className="px-3 py-6 text-center space-y-1.5">
            <Layers className="h-6 w-6 text-fg-3 mx-auto" />
            <p className="text-xs font-semibold text-fg-2">{t('No variations yet')}</p>
            <p className="text-2xs text-fg-3 leading-snug">
              {t('Play moves on the board to add lines.')}
            </p>
          </div>
        ) : (
          chapterGroups.map((group) => {
            const isExpanded = expandedGroups.has(group.id);
            const hasActiveLine = group.lines.some((l) =>
              l.moves.some((m) => fenToNodeId(m.toFen) === currentNodeId)
            );
            const leadLine = group.lines[0];

            return (
              <div key={group.id} className="space-y-0.5">
                <div
                  onClick={() => {
                    toggleGroup(group.id);
                    if (leadLine) onSelectLine(leadLine);
                  }}
                  className={`group flex items-center justify-between gap-1.5 rounded-lg px-2 py-1.5 text-xs cursor-pointer transition-colors ${
                    hasActiveLine
                      ? 'bg-ink/15 border border-ink/35 text-ink font-bold'
                      : 'text-fg hover:bg-fg/[0.06]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <ChevronRight
                      className={`h-3.5 w-3.5 shrink-0 text-fg-3 transition-transform ${
                        isExpanded ? 'rotate-90 text-ink' : ''
                      }`}
                    />
                    <span className="truncate">{groupTitle(group)}</span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-2xs font-mono text-fg-3">
                      {group.lines.length}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleTrainGroup(group);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-win/20 text-win transition-opacity cursor-pointer"
                      title={t('Train {name}', { name: groupTitle(group) })}
                    >
                      <GraduationCap className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="pl-5 space-y-0.5 border-l border-fg/[0.06] ml-3.5">
                    {group.lines.map((line) => {
                      const leafFen =
                        line.moves[line.moves.length - 1]?.toFen ?? STARTING_FEN;
                      const isSelected = fenToNodeId(leafFen) === currentNodeId;
                      return (
                        <button
                          key={line.id}
                          type="button"
                          onClick={() => onSelectLine(line)}
                          className={`w-full flex items-center justify-between gap-1.5 text-left rounded-md px-2 py-1 text-2xs transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-ink/20 text-ink font-bold'
                              : 'text-fg-2 hover:text-fg hover:bg-fg/[0.04]'
                          }`}
                          title={
                            line.openingName
                              ? `${line.eco} ${line.openingName} · ${line.moves.map((m) => m.san).join(' ')}`
                              : line.moves.map((m) => m.san).join(' ')
                          }
                        >
                          <span className="truncate min-w-0">
                            {line.title ||
                              line.moves
                                .slice(0, 5)
                                .map((m) => m.san)
                                .join(' ')}
                          </span>
                          {line.eco && (
                            <span className="shrink-0 rounded bg-fg/5 px-1 py-0.2 text-2xs font-mono text-ink/90">
                              {line.eco}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Bottom CTA: Green "Learn this study" button (exact match to ChessFlare screenshot) */}
      <div className="p-3 border-t border-fg/[0.08] bg-canvas/90">
        <button
          type="button"
          onClick={() => onStartTraining()}
          className="w-full flex items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-win hover:bg-win text-on-ink font-extrabold text-xs py-2.5 px-3 transition active:scale-[0.99] cursor-pointer"
        >
          <GraduationCap className="h-4 w-4 stroke-[2.5]" />
          <span>{t('Learn this study')}</span>
        </button>
      </div>
    </aside>
  );
}
