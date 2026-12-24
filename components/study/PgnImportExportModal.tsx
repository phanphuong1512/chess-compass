'use client';

import { useEscape } from '@/components/study/useEscape';
import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useState, useEffect, useMemo } from 'react';
import { errorText } from '@/lib/i18n';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Upload,
  Download,
  Copy,
  Check,
  Clipboard,
  Link as LinkIcon,
  FileText,
  GitBranch,
  BookOpen,
  Sparkles,
} from 'lucide-react';
import type { Repertoire } from '@/types/chess';
import { LichessLogoIcon } from '@/components/icons/PlatformIcons';
import type { RepertoireDAG } from '@/lib/chess/dag';
import { previewPgnImport } from '@/lib/chess/pgnParser';
import { getSavedLichessToken } from '@/lib/api/lichess';

interface PgnImportExportModalProps {
  isOpen: boolean;
  initialTab?: 'import' | 'export';
  repertoire: Repertoire | null;
  dag: RepertoireDAG;
  onClose: () => void;
  onImportPgn: (
    pgnText: string,
    targetRepertoireId: string
  ) => Promise<{ addedMoves: number; detectedOpenings: string[] }>;
}

export default function PgnImportExportModal({
  isOpen,
  initialTab = 'import',
  repertoire,
  dag,
  onClose,
  onImportPgn,
}: PgnImportExportModalProps) {
  const { t, tp, num } = useI18n();
  const [activeTab, setActiveTab] = useState<'import' | 'export'>(initialTab);

  // Import state
  const [importSource, setImportSource] = useState<'paste' | 'lichess' | 'file'>('paste');
  const [pgnText, setPgnText] = useState('');
  const [studyUrl, setStudyUrl] = useState('');
  const [fetchingStudy, setFetchingStudy] = useState(false);
  const [studyError, setStudyError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    addedMoves: number;
    detectedOpenings: string[];
  } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  // Export state
  const [exportFormat, setExportFormat] = useState<'trim' | 'full'>('trim');
  const [includeComments, setIncludeComments] = useState(true);
  const [copiedPgn, setCopiedPgn] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setImportResult(null);
      setImportError(null);
      setStudyError(null);
      setCopiedPgn(false);
    }
  }, [isOpen, initialTab]);

  const importPreview = useMemo(() => previewPgnImport(pgnText), [pgnText]);

  const exportedPgn = useMemo(() => {
    if (!isOpen || !repertoire || activeTab !== 'export') return '';
    return dag.exportToPgn(repertoire, { format: exportFormat, includeComments });
  }, [isOpen, repertoire, activeTab, dag, exportFormat, includeComments]);

  useEscape(isOpen, onClose);
  if (!isOpen || !repertoire) return null;

  const fetchLichessStudy = async (): Promise<string | null> => {
    if (!studyUrl.trim()) return null;
    setFetchingStudy(true);
    setStudyError(null);
    try {
      const token = getSavedLichessToken();
      const res = await fetch(
        `/api/lichess/study?url=${encodeURIComponent(studyUrl.trim())}`,
        { headers: token ? { 'x-lichess-token': token } : undefined }
      );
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

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setPgnText(String(ev.target?.result || ''));
      setImportResult(null);
      setImportError(null);
    };
    reader.readAsText(file);
  };

  const handleRunImport = async () => {
    if (!repertoire) return;
    let pgnToImport = pgnText;
    if (!pgnToImport.trim() && importSource === 'lichess' && studyUrl.trim()) {
      const fetched = await fetchLichessStudy();
      if (!fetched) return;
      pgnToImport = fetched;
    }
    if (!pgnToImport.trim()) return;
    setIsImporting(true);
    setImportError(null);
    setImportResult(null);
    try {
      const result = await onImportPgn(pgnToImport, repertoire.id);
      setImportResult(result);
    } catch (err) {
      setImportError(errorText(err, t, 'Could not import the PGN.'));
    } finally {
      setIsImporting(false);
    }
  };

  const handleCopyExport = async () => {
    if (!exportedPgn) return;
    try {
      await navigator.clipboard.writeText(exportedPgn);
      setCopiedPgn(true);
      setTimeout(() => setCopiedPgn(false), 2000);
    } catch {}
  };

  const handleDownloadExport = () => {
    if (!exportedPgn) return;
    const blob = new Blob([exportedPgn], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = repertoire.name
      .replace(/[^a-z0-9-_]+/gi, '_')
      .toLowerCase();
    a.download = `${safeName || 'repertoire'}_${exportFormat}.pgn`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-[110] flex items-start justify-center bg-scrim backdrop-blur-sm p-4 overflow-y-auto"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          transition={{ duration: 0.18 }}
          role="dialog"
          aria-modal="true"
          aria-label={activeTab === 'export' ? t('Export') : t('Import')}
          className="relative w-full max-w-[620px] rounded-2xl border border-fg/10 bg-surface p-6 shadow-2xl text-fg my-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            aria-label={t('Close')}
            onClick={onClose}
            className="absolute top-5 right-5 text-fg-2 hover:text-fg transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Header */}
          <div className="mb-4 pr-8">
            <h2 className="text-lg font-extrabold text-fg tracking-tight">
              {t('PGN import and export · {name}', { name: repertoire.name })}
            </h2>
            <p className="text-xs text-fg-2 mt-0.5">
              {repertoire.color === 'white' ? t('White repertoire') : t('Black repertoire')}
            </p>
          </div>

          {/* 2-Tab Bar */}
          <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-fg/10 bg-sunken p-1 mb-5">
            <button
              type="button"
              onClick={() => setActiveTab('import')}
              aria-pressed={activeTab === 'import'} className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors cursor-pointer ${
                activeTab === 'import'
                  ? 'bg-raised text-fg'
                  : 'text-fg-2 hover:text-fg'
              }`}
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{t('Import and merge PGN')}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('export')}
              aria-pressed={activeTab === 'export'} className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors cursor-pointer ${
                activeTab === 'export'
                  ? 'bg-raised text-fg'
                  : 'text-fg-2 hover:text-fg'
              }`}
            >
              <Download className="h-3.5 w-3.5" />
              <span>{t('Export to PGN')}</span>
            </button>
          </div>

          {activeTab === 'import' ? (
            <div className="space-y-4">
              {/* Source Switcher */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-fg">
                  {t('Import source')}
                </span>
                <div className="flex rounded-lg border border-fg/10 bg-fg/5 p-0.5 text-2xs">
                  <button
                    type="button"
                    onClick={() => setImportSource('paste')}
                    aria-pressed={importSource === 'paste'} className={`flex items-center gap-1 rounded px-2.5 py-1 transition-colors cursor-pointer ${
                      importSource === 'paste'
                        ? 'bg-ink/20 text-ink font-bold'
                        : 'text-fg-2 hover:text-fg'
                    }`}
                  >
                    <Clipboard className="h-3 w-3" /> {t('Paste')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportSource('lichess')}
                    aria-pressed={importSource === 'lichess'} className={`flex items-center gap-1 rounded px-2.5 py-1 transition-colors cursor-pointer ${
                      importSource === 'lichess'
                        ? 'bg-ink/20 text-ink font-bold'
                        : 'text-fg-2 hover:text-fg'
                    }`}
                  >
                    <LichessLogoIcon size={12} /> {t('Lichess study')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportSource('file')}
                    aria-pressed={importSource === 'file'} className={`flex items-center gap-1 rounded px-2.5 py-1 transition-colors cursor-pointer ${
                      importSource === 'file'
                        ? 'bg-ink/20 text-ink font-bold'
                        : 'text-fg-2 hover:text-fg'
                    }`}
                  >
                    <FileText className="h-3 w-3" /> {t('.pgn file')}
                  </button>
                </div>
              </div>

              {importSource === 'file' ? (
                <label className="flex flex-col items-center justify-center h-32 rounded-xl border border-dashed border-fg/20 bg-sunken hover:border-ink/50 hover:bg-sunken transition-colors cursor-pointer">
                  <Upload className="h-5 w-5 text-fg-2 mb-1" />
                  <span className="text-xs text-fg font-medium">
                    {t('Upload .pgn or .txt file')}
                  </span>
                  <span className="text-2xs text-fg-3 mt-0.5">
                    {t('Supports multi-chapter PGNs with RAV sub-variations and comments')}
                  </span>
                  <input
                    type="file"
                    accept=".pgn,.txt"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  {pgnText && (
                    <span className="mt-1.5 text-2xs text-win font-semibold">
                      {t('Loaded {n} characters', { n: num(pgnText.length) })}
                    </span>
                  )}
                </label>
              ) : importSource === 'lichess' ? (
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
                      onClick={fetchLichessStudy}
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
                      ✓ {t('Study PGN loaded ({n} characters)', { n: num(pgnText.length) })}
                    </p>
                  )}
                </div>
              ) : (
                <textarea
                  value={pgnText}
                  onChange={(e) => {
                    setPgnText(e.target.value);
                    setImportResult(null);
                    setImportError(null);
                  }}
                  placeholder={t('Paste PGN with variations and comments…\nExample: 1. e4 e5 2. Nc3 Nf6 (2... Nc6 3. Bc4) 3. f4 d5')}
                  rows={5}
                  className="w-full rounded-xl border border-fg/10 bg-sunken p-3 font-mono text-xs text-fg placeholder-fg-3 outline-none focus:border-ink/80 resize-y"
                />
              )}

              {/* Live PGN Parse & ECO Opening Detection Preview */}
              {importPreview.totalMoves > 0 && (
                <div className="rounded-xl border border-win/25 bg-win/[0.06] p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-win flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>{t('PGN preview')}</span>
                    </span>
                    <span className="font-mono text-2xs text-fg">
                      {t('{c} chapters · {m} moves · {l} lines', { c: importPreview.chapterCount, m: importPreview.totalMoves, l: importPreview.variationCount })}
                    </span>
                  </div>

                  {importPreview.detectedOpenings.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {importPreview.detectedOpenings.slice(0, 6).map((op) => (
                        <span
                          key={`${op.eco}-${op.name}`}
                          className="inline-flex items-center gap-1 rounded-md bg-sunken border border-fg/10 px-2 py-0.5 text-2xs text-fg"
                        >
                          <BookOpen className="h-3 w-3 text-ink shrink-0" />
                          <span className="font-mono font-bold text-ink">{op.eco}</span>
                          <span className="truncate max-w-[220px]">{op.name}</span>
                        </span>
                      ))}
                      {importPreview.detectedOpenings.length > 6 && (
                        <span className="text-2xs text-fg-2 self-center">
                          {t('+{n} more', { n: importPreview.detectedOpenings.length - 6 })}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {importError && (
                <div className="rounded-xl border border-loss/30 bg-loss/10 px-3 py-2 text-xs text-loss">
                  {importError}
                </div>
              )}

              {importResult && (
                <div className="rounded-xl border border-win/35 bg-win/15 px-3.5 py-2.5 text-xs text-win space-y-1">
                  <p className="font-bold flex items-center gap-1.5">
                    <Check className="h-4 w-4 text-win" />
                    <span>
                      {tp(importResult.addedMoves, 'Merged {n} new move into {name}.', 'Merged {n} new moves into {name}.', { name: repertoire.name })}
                    </span>
                  </p>
                  {importResult.detectedOpenings.length > 0 && (
                    <p className="text-2xs text-win/90 truncate">
                      {t('Detected: {list}', { list: importResult.detectedOpenings.slice(0, 4).join(' · ') })}
                    </p>
                  )}
                </div>
              )}

              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-fg/[0.08]">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-fg-2 hover:text-fg transition-colors cursor-pointer"
                >
                  {t('Close')}
                </button>
                <button
                  type="button"
                  disabled={
                    isImporting ||
                    fetchingStudy ||
                    (importPreview.totalMoves === 0 && !(importSource === 'lichess' && studyUrl.trim()))
                  }
                  onClick={handleRunImport}
                  className="flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold bg-ink text-on-ink transition hover:bg-ink-strong active:scale-[0.98] disabled:opacity-40 cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>
                    {isImporting ? t('Merging moves…') : t('Import and merge into the repertoire')}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Chessbook 2-Option Format Picker */}
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-fg">
                  {t('Choose export format')}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setExportFormat('trim')}
                    aria-pressed={exportFormat === 'trim'} className={`text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                      exportFormat === 'trim'
                        ? 'border-ink bg-ink/15'
                        : 'border-fg/10 bg-sunken hover:border-fg/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-bold text-fg flex items-center gap-1.5">
                        <GitBranch className="h-3.5 w-3.5 text-ink" />
                        <span>{t('Trim sideline transpositions')}</span>
                      </span>
                      <span className="rounded bg-win/15 px-1.5 py-0.5 text-2xs font-bold text-win">
                        {t('Smallest size')}
                      </span>
                    </div>
                    <p className="text-2xs text-fg-2 leading-snug">
                      {t('Avoids repeating already-exported transpositions so your PGN stays compact.')}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setExportFormat('full')}
                    aria-pressed={exportFormat === 'full'} className={`text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                      exportFormat === 'full'
                        ? 'border-ink bg-ink/15'
                        : 'border-fg/10 bg-sunken hover:border-fg/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-bold text-fg flex items-center gap-1.5">
                        <GitBranch className="h-3.5 w-3.5 text-ink" />
                        <span>{t('Include all transpositions')}</span>
                      </span>
                      <span className="rounded bg-ink/15 px-1.5 py-0.5 text-2xs font-bold text-ink">
                        {t('Most compatible')}
                      </span>
                    </div>
                    <p className="text-2xs text-fg-2 leading-snug">
                      {t('Expands every full branch for Lichess Study, Chessable & ChessBase.')}
                    </p>
                  </button>
                </div>
              </div>

              {/* Include Comments & NAGs Toggle */}
              <label className="flex items-center justify-between rounded-xl border border-fg/10 bg-sunken px-3.5 py-2.5 cursor-pointer">
                <div>
                  <span className="text-xs font-semibold text-fg block">
                    {t('Include move comments & NAG annotations')}
                  </span>
                  <span className="text-2xs text-fg-2">
                    {t('Preserves strategic coach notes, !/? glyphs, and [ECO] opening tags')}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={includeComments}
                  onChange={(e) => setIncludeComments(e.target.checked)}
                  className="h-4 w-4 accent-ink cursor-pointer"
                />
              </label>

              {/* Live Read-Only PGN Preview */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-2xs text-fg-2">
                  <span>{t('PGN Output Preview')}</span>
                  <span className="font-mono">{t('{n} characters', { n: num(exportedPgn.length) })}</span>
                </div>
                <textarea
                  readOnly
                  value={exportedPgn}
                  rows={7}
                  className="w-full rounded-xl border border-fg/10 bg-scrim p-3 font-mono text-2xs text-fg outline-none resize-none leading-relaxed"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-fg/[0.08]">
                <button
                  type="button"
                  onClick={handleCopyExport}
                  className="flex items-center gap-1.5 rounded-xl border border-fg/15 bg-fg/5 hover:bg-fg/10 px-4 py-2 text-xs font-bold text-fg transition-colors cursor-pointer"
                >
                  {copiedPgn ? (
                    <Check className="h-3.5 w-3.5 text-win" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedPgn ? t('PGN copied') : t('Copy PGN')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadExport}
                  className="flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold bg-ink text-on-ink transition hover:bg-ink-strong active:scale-[0.98] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{t('Download .pgn')}</span>
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
