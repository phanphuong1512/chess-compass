'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Swords,
  Upload,
  Clipboard,
  Link as LinkIcon,
  FileText,
  Sparkles,
  ChevronRight,
  Check,
  BookOpen,
  Hammer,
} from 'lucide-react';
import {
  ChessKnightIcon,
  ChessPawnIcon,
  ChessKingIcon,
  ChessBishopIcon,
} from '@/components/icons/ChessPieceIcons';
import type { ChessColor } from '@/types/chess';
import { previewPgnImport } from '@/lib/chess/pgnParser';

interface NewRepertoireModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (data: {
    name: string;
    color: ChessColor;
    firstMove?: string;
    coverStyle?: string;
    pgnText?: string;
  }) => Promise<void>;
  onOpenGameSync?: () => void;
}

const COVER_STYLES: Array<{
  id: string;
  label: string;
  gradient: string;
  piece: 'knight' | 'pawn' | 'king' | 'bishop';
}> = [
  { id: 'vienna', label: 'Castle & Knight', gradient: 'from-emerald-800 to-amber-900', piece: 'knight' },
  { id: 'sicilian', label: 'Dark Citadel', gradient: 'from-purple-900 to-slate-900', piece: 'pawn' },
  { id: 'classical', label: 'Royal Sun', gradient: 'from-amber-700 to-yellow-900', piece: 'king' },
  { id: 'caro', label: 'Forest Citadel', gradient: 'from-teal-900 to-emerald-950', piece: 'bishop' },
];

export default function NewRepertoireModal({
  isOpen,
  onClose,
  onCreate,
  onOpenGameSync,
}: NewRepertoireModalProps) {
  const [name, setName] = useState('');
  const [color, setColor] = useState<ChessColor>('white');
  const [selectedCover, setSelectedCover] = useState('vienna');
  const [createMode, setCreateMode] = useState<'scratch' | 'pgn'>('scratch');
  const [firstMove, setFirstMove] = useState<string>('');
  const [pgnSource, setPgnSource] = useState<'paste' | 'lichess' | 'file'>('paste');
  const [pgnText, setPgnText] = useState('');
  const [studyUrl, setStudyUrl] = useState('');
  const [fetchingStudy, setFetchingStudy] = useState(false);
  const [studyError, setStudyError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const pgnPreview = useMemo(() => previewPgnImport(pgnText), [pgnText]);

  // Auto-fill repertoire name from PGN [Opening] / [Event] / ECO detection if name is blank
  useEffect(() => {
    if (createMode === 'pgn' && !name.trim() && pgnPreview.primaryTitle) {
      setName(pgnPreview.primaryTitle);
    }
  }, [createMode, pgnPreview.primaryTitle, name]);

  if (!isOpen) return null;

  const fetchLichessStudyPgn = async (urlToFetch: string): Promise<string | null> => {
    setFetchingStudy(true);
    setStudyError(null);
    try {
      const res = await fetch(`/api/lichess/study?url=${encodeURIComponent(urlToFetch.trim())}`);
      const json = await res.json();
      if (!res.ok || !json.pgn) {
        setStudyError(json.error || 'Could not load Lichess study PGN');
        return null;
      }
      setPgnText(json.pgn);
      return json.pgn;
    } catch (err) {
      setStudyError(err instanceof Error ? err.message : 'Network error loading Lichess study');
      return null;
    } finally {
      setFetchingStudy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let finalPgn = createMode === 'pgn' ? pgnText.trim() : '';
    if (createMode === 'pgn' && pgnSource === 'lichess' && studyUrl.trim() && !finalPgn) {
      const fetched = await fetchLichessStudyPgn(studyUrl);
      if (fetched) finalPgn = fetched.trim();
    }

    const fallbackTitle = finalPgn ? previewPgnImport(finalPgn).primaryTitle : undefined;
    const finalName = name.trim() || fallbackTitle;
    if (!finalName) return;

    setIsSubmitting(true);
    try {
      await onCreate({
        name: finalName,
        color,
        firstMove: createMode === 'scratch' && color === 'white' && firstMove ? firstMove : undefined,
        coverStyle: selectedCover,
        pgnText: finalPgn || undefined,
      });
      setName('');
      setFirstMove('');
      setPgnText('');
      setStudyUrl('');
      setStudyError(null);
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setPgnText(String(event.target?.result || ''));
      };
      reader.readAsText(file);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-[560px] rounded-2xl border border-white/10 bg-[#141B29] p-6 shadow-2xl text-white my-8"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 right-5 text-gray-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Header */}
          <div className="mb-5">
            <h2 className="text-xl font-bold text-white tracking-tight">New repertoire</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Create a new repertoire from scratch or import PGN.
            </p>
          </div>

          {/* Action Callout: Build it from your games */}
          {onOpenGameSync && (
            <div
              onClick={() => {
                onClose();
                onOpenGameSync();
              }}
              className="mb-5 flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 hover:bg-amber-500/15 transition-all cursor-pointer group"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/20 text-amber-400">
                  <Swords className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-amber-300">Build it from your games</h4>
                  <p className="text-[0.7rem] text-gray-400 mt-0.5 leading-snug">
                    We scan your Lichess or Chess.com games and turn the openings you play most into lines.
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-amber-400/70 group-hover:translate-x-0.5 transition-transform shrink-0" />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Repertoire Name */}
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5">Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., My Sicilian Repertoire"
                autoFocus
                className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-gray-500 outline-none transition-colors focus:border-amber-400/80 focus:ring-1 focus:ring-amber-400/80"
              />
            </div>

            {/* Side Selector (2 clean options: White | Black) */}
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5">Side</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setColor('white')}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    color === 'white'
                      ? 'border-amber-400 bg-amber-400/15 text-amber-300 font-semibold shadow-xs'
                      : 'border-white/10 bg-white/[0.03] text-gray-400 hover:border-white/20 hover:text-white'
                  }`}
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-white border border-gray-300 shrink-0" />
                  White repertoire
                </button>

                <button
                  type="button"
                  onClick={() => setColor('black')}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    color === 'black'
                      ? 'border-amber-400 bg-amber-400/15 text-amber-300 font-semibold shadow-xs'
                      : 'border-white/10 bg-white/[0.03] text-gray-400 hover:border-white/20 hover:text-white'
                  }`}
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-gray-900 border border-gray-600 shrink-0" />
                  Black repertoire
                </button>
              </div>
            </div>

            {/* Choose Cover Illustration */}
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                Cover Theme (optional)
              </label>
              <div className="grid grid-cols-4 gap-2">
                {COVER_STYLES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCover(c.id)}
                    className={`relative flex flex-col items-center justify-center h-16 rounded-xl border bg-gradient-to-br ${c.gradient} p-2 text-center transition-all cursor-pointer ${
                      selectedCover === c.id
                        ? 'border-amber-400 ring-2 ring-amber-400/60 scale-102'
                        : 'border-white/10 opacity-70 hover:opacity-100 hover:border-white/30'
                    }`}
                  >
                    <div className="mb-1 drop-shadow-md flex items-center justify-center">
                      {c.piece === 'knight' ? (
                        <ChessKnightIcon color={color} size={22} />
                      ) : c.piece === 'pawn' ? (
                        <ChessPawnIcon color={color} size={22} />
                      ) : c.piece === 'king' ? (
                        <ChessKingIcon color={color} size={22} />
                      ) : (
                        <ChessBishopIcon color={color} size={22} />
                      )}
                    </div>
                    <span className="text-[0.65rem] font-medium text-white/90 truncate w-full">
                      {c.label}
                    </span>
                    {selectedCover === c.id && (
                      <div className="absolute top-1 right-1 h-3.5 w-3.5 rounded-full bg-amber-400 flex items-center justify-center text-black">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Creation Method: Start from Scratch vs Import PGN / Lichess Study */}
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-black/30 p-1">
                <button
                  type="button"
                  onClick={() => setCreateMode('scratch')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    createMode === 'scratch'
                      ? 'bg-amber-400 text-stone-950 shadow-sm'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <Hammer className="h-3.5 w-3.5" />
                  <span>Start from scratch</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCreateMode('pgn')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    createMode === 'pgn'
                      ? 'bg-amber-400 text-stone-950 shadow-sm'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Import PGN / Study</span>
                </button>
              </div>

              {createMode === 'scratch' ? (
                <div className="rounded-xl border border-white/10 bg-black/25 p-3 space-y-2">
                  {color === 'white' ? (
                    <>
                      <span className="block text-[11px] font-semibold text-gray-300">
                        Optional first move quick-pick
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { value: '', label: 'Empty board' },
                          { value: 'e4', label: '1. e4' },
                          { value: 'd4', label: '1. d4' },
                          { value: 'Nf3', label: '1. Nf3' },
                          { value: 'c4', label: '1. c4' },
                        ].map((opt) => (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() => setFirstMove(opt.value)}
                            className={`rounded-lg border px-2.5 py-1 text-xs font-mono font-bold transition-colors cursor-pointer ${
                              firstMove === opt.value
                                ? 'border-amber-400 bg-amber-400/20 text-amber-300'
                                : 'border-white/10 bg-white/5 text-gray-400 hover:text-white'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="text-[11px] text-gray-400 leading-relaxed">
                      Starts with a clean board so you can build responses move-by-move using the Chessbook Builder, Opening Explorer (all 3,865 ECO lines), or Stockfish 19 NNUE.
                    </p>
                  )}
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-gray-300">PGN Source</label>
                    <div className="flex rounded-lg border border-white/10 bg-white/5 p-0.5 text-[0.65rem]">
                      <button
                        type="button"
                        onClick={() => setPgnSource('paste')}
                        className={`flex items-center gap-1 rounded px-2 py-0.5 transition-colors cursor-pointer ${
                          pgnSource === 'paste'
                            ? 'bg-amber-400/20 text-amber-300 font-semibold'
                            : 'text-gray-400 hover:text-white'
                        }`}
                      >
                        <Clipboard className="h-2.5 w-2.5" /> Paste
                      </button>
                      <button
                        type="button"
                        onClick={() => setPgnSource('lichess')}
                        className={`flex items-center gap-1 rounded px-2 py-0.5 transition-colors cursor-pointer ${
                          pgnSource === 'lichess'
                            ? 'bg-amber-400/20 text-amber-300 font-semibold'
                            : 'text-gray-400 hover:text-white'
                        }`}
                      >
                        <LinkIcon className="h-2.5 w-2.5" /> Lichess study
                      </button>
                      <button
                        type="button"
                        onClick={() => setPgnSource('file')}
                        className={`flex items-center gap-1 rounded px-2 py-0.5 transition-colors cursor-pointer ${
                          pgnSource === 'file'
                            ? 'bg-amber-400/20 text-amber-300 font-semibold'
                            : 'text-gray-400 hover:text-white'
                        }`}
                      >
                        <FileText className="h-2.5 w-2.5" /> File
                      </button>
                    </div>
                  </div>

                  {pgnSource === 'file' ? (
                    <label className="flex flex-col items-center justify-center h-28 rounded-xl border border-dashed border-white/20 bg-black/30 hover:border-amber-400/50 hover:bg-black/40 transition-colors cursor-pointer">
                      <Upload className="h-5 w-5 text-gray-400 mb-1" />
                      <span className="text-xs text-gray-300 font-medium">Upload .pgn file</span>
                      <span className="text-[0.65rem] text-gray-500 mt-0.5">Drag & drop or browse</span>
                      <input
                        type="file"
                        accept=".pgn,.txt"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                      {pgnText && (
                        <span className="mt-1 text-[0.65rem] text-emerald-400 font-medium">
                          ✓ File loaded ({pgnText.length} characters)
                        </span>
                      )}
                    </label>
                  ) : pgnSource === 'lichess' ? (
                    <div className="space-y-2">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={studyUrl}
                          onChange={(e) => {
                            setStudyUrl(e.target.value);
                            setStudyError(null);
                          }}
                          placeholder="https://lichess.org/study/xxxxxxxx"
                          className="flex-1 min-w-0 rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-xs text-white placeholder-gray-500 outline-none focus:border-amber-400/80"
                        />
                        <button
                          type="button"
                          disabled={!studyUrl.trim() || fetchingStudy}
                          onClick={() => fetchLichessStudyPgn(studyUrl)}
                          className="rounded-xl bg-amber-400/20 border border-amber-400/40 px-3.5 py-2 text-xs font-bold text-amber-300 hover:bg-amber-400/30 disabled:opacity-40 cursor-pointer shrink-0"
                        >
                          {fetchingStudy ? 'Loading...' : 'Load PGN'}
                        </button>
                      </div>
                      {studyError && (
                        <p className="text-[0.68rem] text-rose-400 font-medium">{studyError}</p>
                      )}
                      {pgnText && !studyError && (
                        <p className="text-[0.68rem] text-emerald-400 font-medium">
                          ✓ Loaded study PGN ({pgnText.length} characters)
                        </p>
                      )}
                    </div>
                  ) : (
                    <textarea
                      value={pgnText}
                      onChange={(e) => setPgnText(e.target.value)}
                      placeholder="Paste one or more PGN games&#10;e.g. 1. e4 e5 2. Nc3 Nf6 3. Bc4..."
                      rows={4}
                      className="w-full rounded-xl border border-white/10 bg-black/40 p-3 font-mono text-xs text-gray-200 placeholder-gray-500 outline-none focus:border-amber-400/80 resize-none"
                    />
                  )}

                  {pgnPreview.totalMoves > 0 && (
                    <div className="mt-2 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-mono text-emerald-300">
                        <span className="font-bold flex items-center gap-1">
                          <Sparkles className="h-3 w-3" />
                          <span>
                            {pgnPreview.chapterCount} ch · {pgnPreview.totalMoves} moves · {pgnPreview.variationCount} lines
                          </span>
                        </span>
                      </div>
                      {pgnPreview.detectedOpenings.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {pgnPreview.detectedOpenings.slice(0, 4).map((op) => (
                            <span
                              key={`${op.eco}-${op.name}`}
                              className="inline-flex items-center gap-1 rounded bg-black/40 border border-white/10 px-1.5 py-0.5 text-[10px] text-gray-200"
                            >
                              <BookOpen className="h-2.5 w-2.5 text-amber-400 shrink-0" />
                              <span className="font-mono font-bold text-amber-300">{op.eco}</span>
                              <span className="truncate max-w-[180px]">{op.name}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <span className="block text-[0.65rem] text-gray-500 mt-1">
                    Each game becomes a chapter with automatic ECO recognition.
                  </span>
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-gray-400 hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={(!name.trim() && !(createMode === 'pgn' && (pgnText.trim() || studyUrl.trim()))) || isSubmitting}
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-5 py-2 text-xs font-bold text-gray-950 transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-40 cursor-pointer shadow-md"
              >
                {isSubmitting ? 'Creating...' : 'Create'}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
