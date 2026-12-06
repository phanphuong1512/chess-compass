'use client';

import React, { useState, useEffect, useMemo } from 'react';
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
import type { RepertoireDAG } from '@/lib/chess/dag';
import { previewPgnImport } from '@/lib/chess/pgnParser';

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

  if (!isOpen || !repertoire) return null;

  const fetchLichessStudy = async () => {
    if (!studyUrl.trim()) return;
    setFetchingStudy(true);
    setStudyError(null);
    try {
      const res = await fetch(
        `/api/lichess/study?url=${encodeURIComponent(studyUrl.trim())}`
      );
      const json = await res.json();
      if (!res.ok || !json.pgn) {
        setStudyError(json.error || 'Could not load Lichess study PGN');
      } else {
        setPgnText(json.pgn);
      }
    } catch (err) {
      setStudyError(
        err instanceof Error ? err.message : 'Network error loading Lichess study'
      );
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
    if (!pgnText.trim() || !repertoire) return;
    setIsImporting(true);
    setImportError(null);
    setImportResult(null);
    try {
      const result = await onImportPgn(pgnText, repertoire.id);
      setImportResult(result);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Failed to import PGN');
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
        className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          transition={{ duration: 0.18 }}
          className="relative w-full max-w-[620px] rounded-2xl border border-white/10 bg-[#141B29] p-6 shadow-2xl text-white my-8"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 right-5 text-gray-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Header */}
          <div className="mb-4 pr-8">
            <h2 className="text-lg font-extrabold text-white tracking-tight">
              PGN Import & Export · {repertoire.name}
            </h2>
            <p className="text-xs text-gray-400 mt-0.5 capitalize">
              {repertoire.color} repertoire · Automatic 3,865-line ECO book detection & Chessbook transposition formatting
            </p>
          </div>

          {/* 2-Tab Bar */}
          <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-black/30 p-1 mb-5">
            <button
              type="button"
              onClick={() => setActiveTab('import')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors cursor-pointer ${
                activeTab === 'import'
                  ? 'bg-amber-400 text-stone-950 shadow-sm'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Import & Merge PGN</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('export')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors cursor-pointer ${
                activeTab === 'export'
                  ? 'bg-amber-400 text-stone-950 shadow-sm'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export to PGN</span>
            </button>
          </div>

          {activeTab === 'import' ? (
            <div className="space-y-4">
              {/* Source Switcher */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-gray-300">
                  Import source
                </span>
                <div className="flex rounded-lg border border-white/10 bg-white/5 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setImportSource('paste')}
                    className={`flex items-center gap-1 rounded px-2.5 py-1 transition-colors cursor-pointer ${
                      importSource === 'paste'
                        ? 'bg-amber-400/20 text-amber-300 font-bold'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    <Clipboard className="h-3 w-3" /> Paste
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportSource('lichess')}
                    className={`flex items-center gap-1 rounded px-2.5 py-1 transition-colors cursor-pointer ${
                      importSource === 'lichess'
                        ? 'bg-amber-400/20 text-amber-300 font-bold'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    <LinkIcon className="h-3 w-3" /> Lichess Study
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportSource('file')}
                    className={`flex items-center gap-1 rounded px-2.5 py-1 transition-colors cursor-pointer ${
                      importSource === 'file'
                        ? 'bg-amber-400/20 text-amber-300 font-bold'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    <FileText className="h-3 w-3" /> .pgn File
                  </button>
                </div>
              </div>

              {importSource === 'file' ? (
                <label className="flex flex-col items-center justify-center h-32 rounded-xl border border-dashed border-white/20 bg-black/30 hover:border-amber-400/50 hover:bg-black/40 transition-colors cursor-pointer">
                  <Upload className="h-5 w-5 text-gray-400 mb-1" />
                  <span className="text-xs text-gray-200 font-medium">
                    Upload .pgn or .txt file
                  </span>
                  <span className="text-[11px] text-gray-500 mt-0.5">
                    Supports multi-chapter PGNs with RAV sub-variations and comments
                  </span>
                  <input
                    type="file"
                    accept=".pgn,.txt"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  {pgnText && (
                    <span className="mt-1.5 text-[11px] text-emerald-400 font-semibold">
                      ✓ Loaded {pgnText.length.toLocaleString()} characters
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
                      }}
                      placeholder="https://lichess.org/study/xxxxxxxx"
                      className="flex-1 min-w-0 rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-xs text-white placeholder-gray-500 outline-none focus:border-amber-400/80"
                    />
                    <button
                      type="button"
                      disabled={!studyUrl.trim() || fetchingStudy}
                      onClick={fetchLichessStudy}
                      className="rounded-xl bg-amber-400/20 border border-amber-400/40 px-3.5 py-2 text-xs font-bold text-amber-300 hover:bg-amber-400/30 disabled:opacity-40 cursor-pointer shrink-0"
                    >
                      {fetchingStudy ? 'Loading...' : 'Load PGN'}
                    </button>
                  </div>
                  {studyError && (
                    <p className="text-[11px] text-rose-400 font-medium">{studyError}</p>
                  )}
                  {pgnText && !studyError && (
                    <p className="text-[11px] text-emerald-400 font-medium">
                      ✓ Loaded study PGN ({pgnText.length.toLocaleString()} characters)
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
                  placeholder={`Paste PGN with variations and comments...\nExample: 1. e4 e5 2. Nc3 Nf6 (2... Nc6 3. Bc4) 3. f4 d5`}
                  rows={5}
                  className="w-full rounded-xl border border-white/10 bg-black/40 p-3 font-mono text-xs text-gray-200 placeholder-gray-500 outline-none focus:border-amber-400/80 resize-y"
                />
              )}

              {/* Live PGN Parse & ECO Opening Detection Preview */}
              {importPreview.totalMoves > 0 && (
                <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>PGN Preview Ready</span>
                    </span>
                    <span className="font-mono text-[11px] text-gray-300">
                      {importPreview.chapterCount} chapter{importPreview.chapterCount > 1 ? 's' : ''} ·{' '}
                      {importPreview.totalMoves} moves · {importPreview.variationCount} line{importPreview.variationCount > 1 ? 's' : ''}
                    </span>
                  </div>

                  {importPreview.detectedOpenings.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {importPreview.detectedOpenings.slice(0, 6).map((op) => (
                        <span
                          key={`${op.eco}-${op.name}`}
                          className="inline-flex items-center gap-1 rounded-md bg-black/40 border border-white/10 px-2 py-0.5 text-[11px] text-gray-200"
                        >
                          <BookOpen className="h-3 w-3 text-amber-400 shrink-0" />
                          <span className="font-mono font-bold text-amber-300">{op.eco}</span>
                          <span className="truncate max-w-[220px]">{op.name}</span>
                        </span>
                      ))}
                      {importPreview.detectedOpenings.length > 6 && (
                        <span className="text-[11px] text-gray-400 self-center">
                          +{importPreview.detectedOpenings.length - 6} more
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {importError && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  {importError}
                </div>
              )}

              {importResult && (
                <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3.5 py-2.5 text-xs text-emerald-200 space-y-1">
                  <p className="font-bold flex items-center gap-1.5">
                    <Check className="h-4 w-4 text-emerald-400" />
                    <span>
                      Merged {importResult.addedMoves} new move{importResult.addedMoves === 1 ? '' : 's'} into {repertoire.name}!
                    </span>
                  </p>
                  {importResult.detectedOpenings.length > 0 && (
                    <p className="text-[11px] text-emerald-300/90 truncate">
                      Detected: {importResult.detectedOpenings.slice(0, 4).join(' · ')}
                    </p>
                  )}
                </div>
              )}

              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-gray-400 hover:text-white transition-colors cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={importPreview.totalMoves === 0 || isImporting}
                  onClick={handleRunImport}
                  className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-5 py-2 text-xs font-bold text-gray-950 transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-40 cursor-pointer shadow-md"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>
                    {isImporting ? 'Merging moves...' : 'Import & Merge into Repertoire'}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Chessbook 2-Option Format Picker */}
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-gray-300">
                  Choose export format
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setExportFormat('trim')}
                    className={`text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                      exportFormat === 'trim'
                        ? 'border-amber-400 bg-amber-400/15'
                        : 'border-white/10 bg-black/30 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <GitBranch className="h-3.5 w-3.5 text-amber-400" />
                        <span>Trim sideline transpositions</span>
                      </span>
                      <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                        Smallest size
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-400 leading-snug">
                      Avoids repeating already-exported transpositions so your PGN stays compact.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setExportFormat('full')}
                    className={`text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                      exportFormat === 'full'
                        ? 'border-amber-400 bg-amber-400/15'
                        : 'border-white/10 bg-black/30 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <GitBranch className="h-3.5 w-3.5 text-blue-400" />
                        <span>Include all transpositions</span>
                      </span>
                      <span className="rounded bg-blue-500/15 px-1.5 py-0.5 text-[10px] font-bold text-blue-300">
                        Most compatible
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-400 leading-snug">
                      Expands every full branch for Lichess Study, Chessable & ChessBase.
                    </p>
                  </button>
                </div>
              </div>

              {/* Include Comments & NAGs Toggle */}
              <label className="flex items-center justify-between rounded-xl border border-white/10 bg-black/25 px-3.5 py-2.5 cursor-pointer">
                <div>
                  <span className="text-xs font-semibold text-gray-200 block">
                    Include move comments & NAG annotations
                  </span>
                  <span className="text-[11px] text-gray-400">
                    Preserves strategic coach notes, !/? glyphs, and [ECO] opening tags
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={includeComments}
                  onChange={(e) => setIncludeComments(e.target.checked)}
                  className="h-4 w-4 accent-amber-400 cursor-pointer"
                />
              </label>

              {/* Live Read-Only PGN Preview */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-gray-400">
                  <span>PGN Output Preview</span>
                  <span className="font-mono">{exportedPgn.length.toLocaleString()} chars</span>
                </div>
                <textarea
                  readOnly
                  value={exportedPgn}
                  rows={7}
                  className="w-full rounded-xl border border-white/10 bg-black/50 p-3 font-mono text-[11px] text-gray-200 outline-none resize-none leading-relaxed"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={handleCopyExport}
                  className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2 text-xs font-bold text-gray-200 transition-colors cursor-pointer"
                >
                  {copiedPgn ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedPgn ? 'Copied PGN!' : 'Copy PGN'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadExport}
                  className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-5 py-2 text-xs font-bold text-gray-950 transition-all hover:brightness-110 active:scale-[0.98] cursor-pointer shadow-md"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download .pgn</span>
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
