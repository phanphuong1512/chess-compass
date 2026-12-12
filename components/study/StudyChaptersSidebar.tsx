'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useState, useEffect } from 'react';
import {
  Plus,
  GraduationCap,
  PanelLeftClose,
  Trash2,
  Bookmark,
  Layers,
  Crosshair,
} from 'lucide-react';
import type { Repertoire, RepertoireEdge } from '@/types/chess';
import { fenToNodeId } from '@/lib/chess/dag';
import type { RepertoireLine } from '@/lib/chess/repertoireTree';
import type { GapPathStep } from '@/lib/chess/chessbookBuilder';
import { addFolder, emptyTreePrefs, loadTreePrefs, saveTreePrefs, type TreePrefs } from '@/lib/chess/chapterTreePrefs';
import ChapterTreeRows from './ChapterTreeRows';
import AddPositionDialog from './AddPositionDialog';

interface CustomStudyBookmark {
  id: string;
  title: string;
  fen: string;
  kind: 'chapter' | 'position';
  path: GapPathStep[];
  createdAt: number;
}

interface StudyChaptersSidebarProps {
  repertoire: Repertoire;
  allEdges: RepertoireEdge[];
  repertoireLines: RepertoireLine[];
  currentFen: string;
  moveHistory: RepertoireEdge[];
  onSelectLine: (line: RepertoireLine) => void;
  onJumpToPath: (path: GapPathStep[], targetFen: string) => void;
  onStartTraining: (filterNodeIds?: string[], side?: 'white' | 'black', title?: string) => void;
  onDeleteMove?: (edge: RepertoireEdge) => void;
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
  onDeleteMove,
  onCollapse,
}: StudyChaptersSidebarProps) {
  const { t, tp } = useI18n();
  const storageKey = `cc_study_bookmarks_${repertoire.id}`;
  const [bookmarks, setBookmarks] = useState<CustomStudyBookmark[]>([]);
  const [prefs, setPrefs] = useState<TreePrefs>(emptyTreePrefs);
  const [newFolderId, setNewFolderId] = useState<string | null>(null);
  const [addingPosition, setAddingPosition] = useState(false);

  useEffect(() => setPrefs(loadTreePrefs(localStorage, repertoire.id)), [repertoire.id]);
  const updatePrefs = (next: TreePrefs) => {
    setPrefs(next);
    saveTreePrefs(localStorage, repertoire.id, next);
  };

  const handleAddFolder = () => {
    const id = `f${Date.now().toString(36)}`;
    updatePrefs(addFolder(prefs, id, t('Chapter {n}', { n: prefs.folders.length + 1 })));
    setNewFolderId(id);
  };

  const handleAddPosition = (fen: string) => {
    const item: CustomStudyBookmark = {
      id: `bm_${Date.now()}`,
      title: t('Position {n}', { n: bookmarks.filter((b) => b.kind === 'position').length + 1 }),
      fen,
      kind: 'position',
      path: [],
      createdAt: Date.now(),
    };
    saveBookmarks([...bookmarks, item]);
    setAddingPosition(false);
    onJumpToPath([], fen);
  };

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

  const currentNodeId = fenToNodeId(currentFen);

  const handleSelectBookmark = (bm: CustomStudyBookmark) => {
    onJumpToPath(bm.path, bm.fen);
  };

  const handleDeleteBookmark = (id: string) => {
    saveBookmarks(bookmarks.filter((b) => b.id !== id));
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
            {tp(repertoireLines.length, '{n} line', '{n} lines')}
          </p>
        </div>
        {onCollapse && (
          <button
            type="button"
            onClick={onCollapse}
            className="p-1.5 rounded-lg text-fg-2 hover:text-fg hover:bg-fg/10 transition-colors cursor-pointer shrink-0"
            title={t('Collapse chapters panel')}
            aria-label={t('Collapse chapters panel')}
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Action Buttons: + Chapter | + Position (ChessFlare StudyPanel) */}
      <div className="px-3 py-2.5 grid grid-cols-2 gap-2 border-b border-fg/[0.06]">
        <button
          type="button"
          onClick={handleAddFolder}
          title={t('New chapter folder')}
          className="flex items-center justify-center gap-1 rounded-lg bg-ink hover:bg-ink text-on-ink font-extrabold text-xs py-1.5 px-2 transition-colors cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5 stroke-[2.75]" />
          <span>{t('Chapter')}</span>
        </button>
        <button
          type="button"
          onClick={() => setAddingPosition(true)}
          title={t('Add a position by FEN or board editor')}
          className="flex items-center justify-center gap-1 rounded-lg border border-fg/15 bg-fg/5 hover:bg-fg/10 text-fg font-bold text-xs py-1.5 px-2 transition-colors cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{t('Position')}</span>
        </button>
      </div>

      {addingPosition && <AddPositionDialog initialFen={currentFen} onClose={() => setAddingPosition(false)} onAdd={handleAddPosition} />}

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

        {repertoireLines.length === 0 && prefs.folders.length === 0 ? (
          <div className="px-3 py-6 text-center space-y-1.5">
            <Layers className="h-6 w-6 text-fg-3 mx-auto" />
            <p className="text-xs font-semibold text-fg-2">{t('No variations yet')}</p>
            <p className="text-2xs text-fg-3 leading-snug">
              {t('Play moves on the board to add lines.')}
            </p>
          </div>
        ) : (
          <ChapterTreeRows
            repertoireId={repertoire.id}
            color={repertoire.color}
            lines={repertoireLines}
            allEdges={allEdges}
            moveHistory={moveHistory}
            prefs={prefs}
            onPrefs={updatePrefs}
            renameFolderId={newFolderId}
            onRenameFolderDone={() => setNewFolderId(null)}
            onSelectLine={onSelectLine}
            onTrain={(ids, side, title) => onStartTraining(ids, side, title)}
            onDeleteEdge={onDeleteMove}
          />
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
