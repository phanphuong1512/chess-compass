'use client';

import { useEscape } from '@/components/study/useEscape';
import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useState, useMemo, useEffect } from 'react';
import { tk } from '@/lib/i18n';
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
import { LichessLogoIcon } from '@/components/icons/PlatformIcons';
import type { ChessColor } from '@/types/chess';
import { previewPgnImport } from '@/lib/chess/pgnParser';
import { getSavedLichessToken } from '@/lib/api/lichess';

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
  initialMode?: 'scratch' | 'pgn';
}

const COVER_STYLES: Array<{
  id: string;
  label: string;
  gradient: string;
  piece: 'knight' | 'pawn' | 'king' | 'bishop';
}> = [
  { id: 'vienna', label: tk('Knight'), gradient: '', piece: 'knight' },
  { id: 'sicilian', label: tk('Pawn'), gradient: '', piece: 'pawn' },
  { id: 'classical', label: tk('King'), gradient: '', piece: 'king' },
  { id: 'caro', label: tk('Bishop'), gradient: '', piece: 'bishop' },
];

export default function NewRepertoireModal({
  isOpen,
  onClose,
  onCreate,
  onOpenGameSync,
  initialMode = 'scratch',
}: NewRepertoireModalProps) {
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [color, setColor] = useState<ChessColor>('white');
  const [selectedCover, setSelectedCover] = useState('vienna');
  const [createMode, setCreateMode] = useState<'scratch' | 'pgn'>(initialMode);

  useEffect(() => {
    if (isOpen) {
      setCreateMode(initialMode);
    }
  }, [isOpen, initialMode]);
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

  useEscape(isOpen, onClose);
  if (!isOpen) return null;

  const fetchLichessStudyPgn = async (urlToFetch: string): Promise<string | null> => {
    setFetchingStudy(true);
    setStudyError(null);
    try {
      const token = getSavedLichessToken();
      const res = await fetch(`/api/lichess/study?url=${encodeURIComponent(urlToFetch.trim())}`, {
        headers: token ? { 'x-lichess-token': token } : undefined,
      });
      const json = await res.json();
      if (!res.ok || !json.pgn) {
        setStudyError(t(json.error || 'Could not load the Lichess study.'));
        return null;
      }
      setPgnText(json.pgn);
      return json.pgn;
    } catch (err) {
      setStudyError(t('Could not load the Lichess study.'));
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
      if (!fetched) return;
      finalPgn = fetched.trim();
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
      <div className="fixed inset-0 z-[100] flex items-start justify-center bg-scrim backdrop-blur-sm p-4 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.2 }}
          role="dialog"
          aria-modal="true"
          aria-label={t('New repertoire')}
          className="relative w-full max-w-[560px] rounded-2xl border border-fg/10 bg-surface p-6 shadow-2xl text-fg my-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Close button */}
          <button
            type="button"
            aria-label={t('Close')}
            onClick={onClose}
            className="absolute top-5 right-5 text-fg-2 hover:text-fg transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Header */}
          <div className="mb-5">
            <h2 className="text-xl font-bold text-fg tracking-tight">{t('New repertoire')}</h2>
            <p className="text-xs text-fg-2 mt-0.5">
              {t('Create a new repertoire from scratch or import PGN.')}
            </p>
          </div>

          {/* Action Callout: Build it from your games */}
          {onOpenGameSync && (
            <div
              onClick={() => {
                onClose();
                onOpenGameSync();
              }}
              className="mb-5 flex items-center justify-between rounded-xl border border-ink/30 bg-ink/10 p-3.5 hover:bg-ink/15 transition cursor-pointer group"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink/20 text-ink">
                  <Swords className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-ink">{t('Build it from your games')}</h4>
                  <p className="text-2xs text-fg-2 mt-0.5 leading-snug">
                    {t('We scan your Chess.com or Lichess games and turn the openings you play most into lines.')}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-ink/70 group-hover:translate-x-0.5 transition-transform shrink-0" />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Repertoire Name */}
            <div>
              <label className="block text-xs font-semibold text-fg mb-1.5">{t('Name')}</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('e.g., My Sicilian Repertoire')}
                autoFocus
                className="w-full rounded-xl border border-fg/10 bg-sunken px-3.5 py-2.5 text-sm text-fg placeholder-fg-3 outline-none transition-colors focus:border-ink/80 focus:ring-1 focus:ring-ink/80"
              />
            </div>

            {/* Side Selector (2 clean options: White | Black) */}
            <div>
              <label className="block text-xs font-semibold text-fg mb-1.5">{t('Side')}</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setColor('white')}
                  aria-pressed={color === 'white'} className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    color === 'white'
                      ? 'border-ink bg-ink/15 text-ink font-semibold'
                      : 'border-fg/10 bg-fg/[0.03] text-fg-2 hover:border-fg/20 hover:text-fg'
                  }`}
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-raised border border-line shrink-0" />
                  {t('White repertoire')}
                </button>

                <button
                  type="button"
                  onClick={() => setColor('black')}
                  aria-pressed={color === 'black'} className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    color === 'black'
                      ? 'border-ink bg-ink/15 text-ink font-semibold'
                      : 'border-fg/10 bg-fg/[0.03] text-fg-2 hover:border-fg/20 hover:text-fg'
                  }`}
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-surface border border-line shrink-0" />
                  {t('Black repertoire')}
                </button>
              </div>
            </div>

            {/* Choose Cover Illustration */}
            <div>
              <label className="block text-xs font-semibold text-fg mb-1.5">
                {t('Cover (optional)')}
              </label>
              <div className="grid grid-cols-4 gap-2">
                {COVER_STYLES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCover(c.id)}
                    aria-pressed={selectedCover === c.id} className={`relative flex flex-col items-center justify-center h-16 rounded-xl border ${c.gradient} p-2 text-center transition cursor-pointer ${
                      selectedCover === c.id
                        ? 'border-ink ring-2 ring-ink/60 scale-102'
                        : 'border-fg/10 opacity-70 hover:opacity-100 hover:border-fg/30'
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
                    <span className="text-2xs font-medium text-fg/90 truncate w-full">
                      {t(c.label)}
                    </span>
                    {selectedCover === c.id && (
                      <div className="absolute top-1 right-1 h-3.5 w-3.5 rounded-full bg-ink flex items-center justify-center text-on-ink">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Creation Method: Start from Scratch vs Import PGN / Lichess Study */}
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-fg/10 bg-sunken p-1">
                <button
                  type="button"
                  onClick={() => setCreateMode('scratch')}
                  aria-pressed={createMode === 'scratch'} className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    createMode === 'scratch'
                      ? 'bg-raised text-fg'
                      : 'text-fg-2 hover:text-fg'
                  }`}
                >
                  <Hammer className="h-3.5 w-3.5" />
                  <span>{t('Start from scratch')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCreateMode('pgn')}
                  aria-pressed={createMode === 'pgn'} className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    createMode === 'pgn'
                      ? 'bg-raised text-fg'
                      : 'text-fg-2 hover:text-fg'
                  }`}
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>{t('Import PGN / Study')}</span>
                </button>
              </div>

              {createMode === 'scratch' ? (
                <div className="rounded-xl border border-fg/10 bg-sunken p-3 space-y-2">
                  {color === 'white' ? (
                    <>
                      <span className="block text-2xs font-semibold text-fg">
                        {t('Optional first move quick-pick')}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { value: '', label: t('Empty board') },
                          { value: 'e4', label: '1. e4' },
                          { value: 'd4', label: '1. d4' },
                          { value: 'Nf3', label: '1. Nf3' },
                          { value: 'c4', label: '1. c4' },
                        ].map((opt) => (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() => setFirstMove(opt.value)}
                            aria-pressed={firstMove === opt.value} className={`rounded-lg border px-2.5 py-1 text-xs font-mono font-bold transition-colors cursor-pointer ${
                              firstMove === opt.value
                                ? 'border-ink bg-ink/20 text-ink'
                                : 'border-fg/10 bg-fg/5 text-fg-2 hover:text-fg'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="text-2xs text-fg-2 leading-relaxed">
                      {t('Starts with an empty board; build your replies move by move with the builder, the opening explorer or Stockfish 19.')}
                    </p>
                  )}
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-fg">{t('PGN Source')}</label>
                    <div className="flex rounded-lg border border-fg/10 bg-fg/5 p-0.5 text-2xs">
                      <button
                        type="button"
                        onClick={() => setPgnSource('paste')}
                        aria-pressed={pgnSource === 'paste'} className={`flex items-center gap-1 rounded px-2 py-0.5 transition-colors cursor-pointer ${
                          pgnSource === 'paste'
                            ? 'bg-ink/20 text-ink font-semibold'
                            : 'text-fg-2 hover:text-fg'
                        }`}
                      >
                        <Clipboard className="h-2.5 w-2.5" /> {t('Paste')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPgnSource('lichess')}
                        aria-pressed={pgnSource === 'lichess'} className={`flex items-center gap-1 rounded px-2 py-0.5 transition-colors cursor-pointer ${
                          pgnSource === 'lichess'
                            ? 'bg-ink/20 text-ink font-semibold'
                            : 'text-fg-2 hover:text-fg'
                        }`}
                      >
                        <LichessLogoIcon size={11} /> {t('Lichess study')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPgnSource('file')}
                        aria-pressed={pgnSource === 'file'} className={`flex items-center gap-1 rounded px-2 py-0.5 transition-colors cursor-pointer ${
                          pgnSource === 'file'
                            ? 'bg-ink/20 text-ink font-semibold'
                            : 'text-fg-2 hover:text-fg'
                        }`}
                      >
                        <FileText className="h-2.5 w-2.5" /> {t('File')}
                      </button>
                    </div>
                  </div>

                  {pgnSource === 'file' ? (
                    <label className="flex flex-col items-center justify-center h-28 rounded-xl border border-dashed border-fg/20 bg-sunken hover:border-ink/50 hover:bg-sunken transition-colors cursor-pointer">
                      <Upload className="h-5 w-5 text-fg-2 mb-1" />
                      <span className="text-xs text-fg font-medium">{t('Upload .pgn file')}</span>
                      <span className="text-2xs text-fg-3 mt-0.5">{t('Drag & drop or browse')}</span>
                      <input
                        type="file"
                        accept=".pgn,.txt"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                      {pgnText && (
                        <span className="mt-1 text-2xs text-win font-medium">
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
                            if (pgnText) setPgnText('');
                          }}
                          placeholder="https://lichess.org/study/xxxxxxxx"
                          className="flex-1 min-w-0 rounded-xl border border-fg/10 bg-sunken px-3.5 py-2.5 text-xs text-fg placeholder-fg-3 outline-none focus:border-ink/80"
                        />
                        <button
                          type="button"
                          disabled={!studyUrl.trim() || fetchingStudy}
                          onClick={() => fetchLichessStudyPgn(studyUrl)}
                          className="rounded-xl bg-ink/20 border border-ink/40 px-3.5 py-2 text-xs font-bold text-ink hover:bg-ink/30 disabled:opacity-40 cursor-pointer shrink-0"
                        >
                          {fetchingStudy ? t('Loading…') : t('Load PGN')}
                        </button>
                      </div>
                      {studyError && (
                        <p className="text-2xs text-loss font-medium">{studyError}</p>
                      )}
                      {pgnText && !studyError && (
                        <p className="text-2xs text-win font-medium">
                          ✓ {t('Study PGN loaded ({n} characters)', { n: pgnText.length })}
                        </p>
                      )}
                    </div>
                  ) : (
                    <textarea
                      value={pgnText}
                      onChange={(e) => setPgnText(e.target.value)}
                      placeholder={t('Paste one or more PGN games, e.g. 1. e4 e5 2. Nc3 Nf6 3. Bc4…')}
                      rows={4}
                      className="w-full rounded-xl border border-fg/10 bg-sunken p-3 font-mono text-xs text-fg placeholder-fg-3 outline-none focus:border-ink/80 resize-none"
                    />
                  )}

                  {pgnPreview.totalMoves > 0 && (
                    <div className="mt-2 rounded-xl border border-win/25 bg-win/[0.06] p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between text-2xs font-mono text-win">
                        <span className="font-bold flex items-center gap-1">
                          <Sparkles className="h-3 w-3" />
                          <span>
                            {t('{c} chapters · {m} moves · {l} lines', { c: pgnPreview.chapterCount, m: pgnPreview.totalMoves, l: pgnPreview.variationCount })}
                          </span>
                        </span>
                      </div>
                      {pgnPreview.detectedOpenings.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {pgnPreview.detectedOpenings.slice(0, 4).map((op) => (
                            <span
                              key={`${op.eco}-${op.name}`}
                              className="inline-flex items-center gap-1 rounded bg-sunken border border-fg/10 px-1.5 py-0.5 text-2xs text-fg"
                            >
                              <BookOpen className="h-2.5 w-2.5 text-ink shrink-0" />
                              <span className="font-mono font-bold text-ink">{op.eco}</span>
                              <span className="truncate max-w-[180px]">{op.name}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <span className="block text-2xs text-fg-3 mt-1">
                    {t('Each game becomes a chapter with automatic ECO recognition.')}
                  </span>
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-fg/[0.08]">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-fg-2 hover:text-fg transition-colors cursor-pointer"
              >
                {t('Cancel')}
              </button>
              <button
                type="submit"
                disabled={(!name.trim() && !(createMode === 'pgn' && (pgnText.trim() || studyUrl.trim()))) || isSubmitting}
                className="flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold bg-ink text-on-ink transition hover:bg-ink-strong active:scale-[0.98] disabled:opacity-40 cursor-pointer"
              >
                {isSubmitting ? t('Creating…') : t('Create')}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
