import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shop, PrintPreferences, UploadedDoc, PreFlightReport, PreFlightIssue } from '../types';
import { runPreflightScan } from '../services/preflightService';
import { SAMPLE_DOCUMENTS } from '../data/mockShops';
import { buildPreviewPage } from '../utils/documentPreviewModel';
import {
  UploadCloud,
  FileText,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  RotateCw,
  Crop,
  EyeOff,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ScanSearch,
  X,
  Check,
  ZoomIn,
  ZoomOut,
  Maximize2,
  LocateFixed,
  SpellCheck,
  Undo2,
} from 'lucide-react';

interface UploadPreFlightViewProps {
  shop: Shop;
  preferences: PrintPreferences;
  onProceedToPayment: (doc: UploadedDoc, prefs: PrintPreferences) => void;
  onBack: () => void;
}

type Stage = 'empty' | 'prompt' | 'scanning' | 'review';

export const UploadPreFlightView: React.FC<UploadPreFlightViewProps> = ({
  shop,
  preferences,
  onProceedToPayment,
  onBack,
}) => {
  const [doc, setDoc] = useState<UploadedDoc | null>(null);
  const [stage, setStage] = useState<Stage>('empty');
  const [simulateFlag, setSimulateFlag] = useState<string | undefined>(undefined);
  const [report, setReport] = useState<PreFlightReport | null>(null);
  const [activePage, setActivePage] = useState(1);
  const [fixedIssueIndexes, setFixedIssueIndexes] = useState<number[]>([]);
  const [ignoredIssueIndexes, setIgnoredIssueIndexes] = useState<number[]>([]);
  const [focusedIssueIdx, setFocusedIssueIdx] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [zoom, setZoom] = useState<number>(100);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  const previewScrollRef = useRef<HTMLDivElement | null>(null);
  const highlightedElRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [objectUrl]);

  // Ensure page always starts cleanly at top when entering Upload view
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, []);

  // Scroll ONLY inside the preview stage container (never jerk the outer page!)
  useEffect(() => {
    if (stage === 'review' && focusedIssueIdx !== null && highlightedElRef.current && previewScrollRef.current) {
      const timer = window.setTimeout(() => {
        const container = previewScrollRef.current;
        const target = highlightedElRef.current;
        if (!container || !target) return;
        const cRect = container.getBoundingClientRect();
        const tRect = target.getBoundingClientRect();
        const nextTop = container.scrollTop + (tRect.top - cRect.top) - cRect.height / 2 + tRect.height / 2;
        const nextLeft = container.scrollLeft + (tRect.left - cRect.left) - cRect.width / 2 + tRect.width / 2;
        container.scrollTo({
          top: Math.max(0, nextTop),
          left: Math.max(0, nextLeft),
          behavior: 'smooth',
        });
      }, 120);
      return () => window.clearTimeout(timer);
    }
  }, [stage, activePage, focusedIssueIdx, zoom]);

  const selectDocument = (newDoc: UploadedDoc, flag?: string, previewUrl?: string | null) => {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }
    setObjectUrl(previewUrl || null);
    setDoc(previewUrl ? { ...newDoc, previewUrl } : newDoc);
    setSimulateFlag(flag);
    setReport(null);
    setFixedIssueIndexes([]);
    setIgnoredIssueIndexes([]);
    setFocusedIssueIdx(null);
    setActivePage(1);
    setZoom(100);
    setStage('prompt');
  };

  const handleFileInput = (file?: File | null) => {
    if (!file) return;
    const guessedPages = /report|manual|thesis/i.test(file.name)
      ? 14
      : /resume|cv/i.test(file.name)
      ? 2
      : 8;
    const url = file.type.startsWith('image/') || file.type === 'application/pdf'
      ? URL.createObjectURL(file)
      : null;
    selectDocument(
      {
        id: `doc-${Date.now()}`,
        name: file.name,
        size: `${Math.max(0.1, file.size / (1024 * 1024)).toFixed(1)} MB`,
        fileType: file.type || 'application/pdf',
        pageCount: guessedPages,
        rotation: 0,
        croppedBorders: false,
        excludedPages: [],
      },
      undefined,
      url
    );
  };

  const handleSelectSample = (sample: (typeof SAMPLE_DOCUMENTS)[number]) => {
    const flag = sample.hasMarginIssue
      ? 'margin_error'
      : sample.hasTypoIssue
      ? 'typo_warning'
      : undefined;
    selectDocument(
      {
        id: `sample-${sample.id}-${Date.now()}`,
        name: sample.name,
        size: sample.size,
        fileType: sample.fileType,
        pageCount: sample.pageCount,
        rotation: 0,
        croppedBorders: false,
        excludedPages: [],
      },
      flag,
      null
    );
  };

  const handleRunAiCheck = async () => {
    if (!doc) return;
    setStage('scanning');
    setFixedIssueIndexes([]);
    setIgnoredIssueIndexes([]);
    setFocusedIssueIdx(null);
    const minDelay = new Promise((res) => setTimeout(res, 950));
    try {
      const [result] = await Promise.all([
        runPreflightScan(doc.name, doc.pageCount, simulateFlag),
        minDelay,
      ]);
      setReport(result);
      if (result.issues.length > 0) {
        const firstPg = Math.min(doc.pageCount, result.issues[0].pageNumber || 1);
        setActivePage(firstPg);
        setFocusedIssueIdx(0);
      } else {
        setActivePage(1);
      }
      setStage('review');
    } catch {
      setStage('review');
    }
  };

  const handleSkipToPayment = () => {
    if (!doc) return;
    onProceedToPayment(
      report ? { ...doc, preflight: report } : doc,
      {
        ...preferences,
        pageCount: Math.max(1, doc.pageCount - (doc.excludedPages?.length || 0)),
      }
    );
  };

  const handleApproveIssue = (idx: number) => {
    if (!doc || !report) return;
    const issue = report.issues[idx];
    if (issue?.type === 'margin') {
      setDoc({ ...doc, croppedBorders: true });
    }
    setIgnoredIssueIndexes((prev) => prev.filter((i) => i !== idx));
    setFixedIssueIndexes((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
    setActivePage(Math.min(doc.pageCount, issue?.pageNumber || 1));
    setFocusedIssueIdx(idx);
  };

  const handleUndoIssue = (idx: number) => {
    setFixedIssueIndexes((prev) => prev.filter((i) => i !== idx));
    setIgnoredIssueIndexes((prev) => prev.filter((i) => i !== idx));
  };

  const handleIgnoreIssue = (idx: number) => {
    setFixedIssueIndexes((prev) => prev.filter((i) => i !== idx));
    setIgnoredIssueIndexes((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
  };

  const handleApplyAllFixes = () => {
    if (!doc || !report) return;
    const hasMargin = report.issues.some((i) => i.type === 'margin');
    if (hasMargin) {
      setDoc({ ...doc, croppedBorders: true });
    }
    setIgnoredIssueIndexes([]);
    setFixedIssueIndexes(report.issues.map((_, i) => i));
  };

  const handleLocateIssue = (idx: number) => {
    if (!doc || !report) return;
    const issue = report.issues[idx];
    const targetPage = Math.min(doc.pageCount, issue?.pageNumber || 1);
    setActivePage(targetPage);
    setFocusedIssueIdx(idx);
    if (zoom < 110) {
      setZoom(115);
    }
  };

  const handleRotate = () => {
    if (!doc) return;
    setDoc({ ...doc, rotation: (doc.rotation + 90) % 360 });
  };

  const handleToggleAutoFit = () => {
    if (!doc) return;
    setDoc({ ...doc, croppedBorders: !doc.croppedBorders });
  };

  const handleToggleExcludePage = () => {
    if (!doc) return;
    const excluded = doc.excludedPages || [];
    const exists = excluded.includes(activePage);
    if (!exists && excluded.length >= doc.pageCount - 1) return;
    setDoc({
      ...doc,
      excludedPages: exists
        ? excluded.filter((p) => p !== activePage)
        : [...excluded, activePage],
    });
  };

  const handleResetDocument = () => {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    setObjectUrl(null);
    setDoc(null);
    setReport(null);
    setFixedIssueIndexes([]);
    setIgnoredIssueIndexes([]);
    setFocusedIssueIdx(null);
    setZoom(100);
    setStage('empty');
  };

  const isCurrentPageExcluded = Boolean(doc?.excludedPages?.includes(activePage));
  const printablePageCount = doc
    ? Math.max(1, doc.pageCount - (doc.excludedPages?.length || 0))
    : 0;

  const isSplitMode = Boolean(doc && (stage === 'scanning' || stage === 'review'));

  const pageData = useMemo(() => {
    if (!doc) return null;
    return buildPreviewPage(doc.name, activePage, doc.pageCount, preferences.format);
  }, [doc, activePage, preferences.format]);

  const activePageIssues = useMemo(() => {
    if (!report) return [];
    return report.issues
      .map((issue, idx) => ({ issue, idx }))
      .filter(({ issue }) => (issue.pageNumber || 1) === activePage);
  }, [report, activePage]);

  const flaggedPageNumbers = useMemo(() => {
    const map = new Map<number, { unfixed: number; fixed: number }>();
    report?.issues.forEach((issue, idx) => {
      const pg = issue.pageNumber || 1;
      const entry = map.get(pg) || { unfixed: 0, fixed: 0 };
      if (fixedIssueIndexes.includes(idx) || ignoredIssueIndexes.includes(idx)) {
        entry.fixed += 1;
      } else {
        entry.unfixed += 1;
      }
      map.set(pg, entry);
    });
    return map;
  }, [report, fixedIssueIndexes, ignoredIssueIndexes]);

  const unfixedCount = report
    ? report.issues.filter(
        (_, i) => !fixedIssueIndexes.includes(i) && !ignoredIssueIndexes.includes(i)
      ).length
    : 0;

  const isRealImage = Boolean(objectUrl && doc?.fileType.startsWith('image/'));
  const isRealPdf = Boolean(objectUrl && doc?.fileType === 'application/pdf');

  // Helper that highlights or replaces an exact phrase inside a rendered text section
  const renderSectionText = (text: string, zone: string) => {
    const match = activePageIssues.find(
      ({ issue }) => issue.highlightZone === zone && issue.originalText && text.includes(issue.originalText)
    );

    if (!match) {
      return text;
    }

    const { issue, idx } = match;
    const target = issue.originalText || '';
    const isFixed = fixedIssueIndexes.includes(idx);
    const isIgnored = ignoredIssueIndexes.includes(idx);
    const isFocused = focusedIssueIdx === idx;
    const splitIdx = text.indexOf(target);
    if (splitIdx === -1) return text;

    const before = text.slice(0, splitIdx);
    const after = text.slice(splitIdx + target.length);

    return (
      <>
        {before}
        <motion.mark
          ref={(el) => {
            if (isFocused) highlightedElRef.current = el;
          }}
          key={`${issue.id || idx}-${isFixed ? 'fixed' : 'raw'}-${isFocused ? 'focus' : 'idle'}`}
          initial={isFocused ? { scale: 0.96 } : false}
          animate={
            isFocused
              ? {
                  scale: [1, 1.03, 1],
                }
              : { scale: 1 }
          }
          transition={{ duration: 0.45 }}
          onClick={() => handleLocateIssue(idx)}
          className={`relative inline-flex flex-wrap items-center gap-1 rounded-xs px-1 py-0.5 cursor-pointer transition-all ${
            isFixed
              ? 'bg-emerald-100 text-emerald-950 ring-1 ring-emerald-500/60'
              : isIgnored
              ? 'bg-slate-200/80 text-slate-600'
              : isFocused
              ? 'bg-amber-200/95 text-slate-950 ring-2 ring-amber-500 shadow-[0_0_0_4px_rgba(245,158,11,0.25)]'
              : 'bg-amber-100/90 text-slate-950 underline decoration-wavy decoration-amber-600 underline-offset-2 hover:bg-amber-200'
          }`}
        >
          <span>{isFixed && issue.replacementText ? issue.replacementText : target}</span>
          {!isFixed && !isIgnored && isFocused && issue.replacementText && (
            <span className="inline-flex items-center gap-1 ml-1 px-1.5 py-0.5 rounded-xs bg-slate-900 text-teal-300 text-[10px] font-bold tracking-tight whitespace-nowrap shadow-sm">
              → {issue.replacementText}
            </span>
          )}
          {isFixed && (
            <span className="inline-flex items-center text-emerald-700">
              <Check className="w-3 h-3 stroke-[3]" />
            </span>
          )}
        </motion.mark>
        {after}
      </>
    );
  };

  return (
    <div className="w-full space-y-4">
      {/* Minimal Edge-to-Edge Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 w-full">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/95 dark:bg-[#0e1820] border border-slate-200 dark:border-slate-800 hover:border-teal-400 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to {shop.name}</span>
        </button>

        <div className="flex items-center gap-3">
          {stage === 'review' && (
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300">
              <Sparkles className="w-3.5 h-3.5" />
              {unfixedCount === 0
                ? 'All checks cleared'
                : `${unfixedCount} ${unfixedCount === 1 ? 'flag' : 'flags'} awaiting review`}
            </span>
          )}
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Step 3 of 4 · Upload &amp; AI Review
          </span>
        </div>
      </div>

      {/* FULL-WINDOW ADAPTIVE LAYOUT:
          - Initially: Upload Deck spans 100% width cleanly.
          - After clicking "Run AI Check": Upload Deck smoothly slides to the LEFT rail,
            while the remaining full viewport width opens a large Zoomable Preview + Flagged Changes panel! */}
      <div
        className={`w-full flex flex-col ${
          isSplitMode ? 'lg:flex-row lg:items-start gap-5' : 'gap-5'
        }`}
      >
        {/* UPLOAD DECK (Morphs smoothly from full width -> sleek left rail!) */}
        <motion.aside
          layout
          transition={{ type: 'spring', stiffness: 250, damping: 28, mass: 0.9 }}
          className={
            isSplitMode
              ? 'w-full lg:w-[300px] xl:w-[340px] shrink-0 overflow-hidden rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0e1820] shadow-[0_14px_40px_-24px_rgba(15,23,42,0.3)]'
              : 'w-full overflow-hidden rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0e1820] shadow-[0_18px_48px_-24px_rgba(15,23,42,0.3)]'
          }
        >
          <div className="h-1 w-full bg-gradient-to-r from-teal-500 via-sky-500 to-teal-400" />

          {!isSplitMode ? (
            /* FULL-WIDTH INITIAL UPLOAD VIEW (Extends edge-to-edge on any screen/zoom) */
            <div className="p-6 sm:p-10 lg:p-12 space-y-7 w-full">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div className="space-y-1">
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    {doc ? 'Document ready for pre-flight' : 'Upload your document'}
                  </h1>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Ready for <span className="font-semibold text-slate-700 dark:text-slate-200">{shop.name}</span> · {preferences.printType.toUpperCase()} · {preferences.format}
                  </p>
                </div>
                {doc && (
                  <button
                    type="button"
                    onClick={handleResetDocument}
                    className="self-start sm:self-auto px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-teal-500 cursor-pointer"
                  >
                    Choose another file
                  </button>
                )}
              </div>

              {/* Wide Edge-to-Edge Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleFileInput(e.dataTransfer.files?.[0]);
                }}
                className={`relative w-full rounded-lg border-2 border-dashed py-14 sm:py-20 px-6 text-center transition-all cursor-pointer group ${
                  isDragging
                    ? 'border-teal-500 bg-teal-50/70 dark:bg-teal-950/35 scale-[1.005]'
                    : 'border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-[#091218] hover:border-teal-500 hover:bg-teal-50/30 dark:hover:bg-teal-950/20'
                }`}
              >
                <input
                  type="file"
                  accept=".pdf,.docx,.doc,.png,.jpg,.jpeg"
                  onChange={(e) => handleFileInput(e.target.files?.[0])}
                  aria-label="Upload document file"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <div className="w-16 h-16 rounded-lg bg-teal-50 dark:bg-teal-950/70 border border-teal-200 dark:border-teal-800/70 flex items-center justify-center mx-auto mb-4 group-hover:scale-105 transition-transform">
                  {doc ? (
                    <FileText className="w-8 h-8 text-teal-600 dark:text-teal-400" />
                  ) : (
                    <UploadCloud className="w-8 h-8 text-teal-600 dark:text-teal-400" />
                  )}
                </div>
                <p className="text-lg font-bold text-slate-900 dark:text-white">
                  {doc ? doc.name : 'Drop PDF, DOCX, or image here'}
                </p>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5">
                  {doc
                    ? `${doc.size} · ${doc.pageCount} pages selected · Click to replace`
                    : 'or click anywhere to browse from your device — extends cleanly to fill your screen'}
                </p>
              </div>

              {/* Quick Demo Files — Full Width Responsive Row */}
              <div className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                    <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                    <span>Quick Demo Files</span>
                  </div>
                  <span className="text-[11px] text-slate-400 hidden sm:inline">
                    Try the Typo demo to test click-to-highlight spelling fixes
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {SAMPLE_DOCUMENTS.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => handleSelectSample(sample)}
                      className="p-4 rounded-md border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#091218] hover:border-teal-500 dark:hover:border-teal-500 hover:bg-teal-50/40 dark:hover:bg-teal-950/25 text-left transition-all cursor-pointer group"
                    >
                      <div className="flex items-center gap-2.5">
                        <FileText className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                        <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                          {sample.name}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        <span>{sample.pageCount} pgs · {sample.size}</span>
                        {sample.hasMarginIssue ? (
                          <span className="font-semibold text-teal-700 dark:text-teal-400">Margin demo</span>
                        ) : sample.hasTypoIssue ? (
                          <span className="font-semibold text-sky-700 dark:text-sky-400">Typo demo</span>
                        ) : (
                          <span className="font-semibold text-emerald-700 dark:text-emerald-400">Clean</span>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* LEFT RAIL STATE (After Upload Deck slides smoothly left!) */
            doc && (
              <motion.div
                initial={{ opacity: 0.4 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.25 }}
                className="p-5 space-y-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-md bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                        Uploaded File
                      </div>
                      <h2 className="text-sm font-extrabold text-slate-900 dark:text-white break-words leading-snug mt-0.5">
                        {doc.name}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-1">
                        {doc.size} · {printablePageCount}/{doc.pageCount} pgs
                      </p>
                    </div>
                  </div>

                  {/* Quick Summary Badges */}
                  <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                    <span className="px-2 py-0.5 rounded-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                      {preferences.printType.toUpperCase()}
                    </span>
                    <span className="px-2 py-0.5 rounded-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                      {preferences.format}
                    </span>
                    {doc.rotation !== 0 && (
                      <span className="px-2 py-0.5 rounded-xs bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 tabular-nums">
                        {doc.rotation}°
                      </span>
                    )}
                    {doc.croppedBorders && (
                      <span className="px-2 py-0.5 rounded-xs bg-teal-100 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300">
                        Safe margins
                      </span>
                    )}
                  </div>

                  {/* Replace / Re-scan / Change */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleRunAiCheck}
                      className="px-3 py-2 rounded-md border border-slate-200 dark:border-slate-700 hover:border-teal-500 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      <span>Re-scan</span>
                    </button>
                    <label className="px-3 py-2 rounded-md border border-slate-200 dark:border-slate-700 hover:border-teal-500 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer transition-colors">
                      Replace
                      <input
                        type="file"
                        accept=".pdf,.docx,.doc,.png,.jpg,.jpeg"
                        onChange={(e) => handleFileInput(e.target.files?.[0])}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={handleResetDocument}
                    className="w-full py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                  >
                    Change document
                  </button>
                </div>

                {/* Compact Page Jumper Grid */}
                {stage === 'review' && (
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <span>Pages ({doc.pageCount})</span>
                      {flaggedPageNumbers.size > 0 && (
                        <span className="text-amber-600 dark:text-amber-400 normal-case font-semibold">
                          Dots = AI flags
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-5 sm:grid-cols-7 lg:grid-cols-4 gap-1.5 max-h-56 overflow-y-auto pr-0.5">
                      {Array.from({ length: doc.pageCount }, (_, idx) => {
                        const pg = idx + 1;
                        const flagInfo = flaggedPageNumbers.get(pg);
                        const isExcluded = doc.excludedPages.includes(pg);
                        const isActive = activePage === pg;
                        return (
                          <button
                            key={pg}
                            type="button"
                            onClick={() => {
                              setActivePage(pg);
                              const matchIdx = report?.issues.findIndex(
                                (iss) => (iss.pageNumber || 1) === pg
                              );
                              setFocusedIssueIdx(matchIdx !== undefined && matchIdx >= 0 ? matchIdx : null);
                            }}
                            className={`relative h-9 rounded-md border text-xs font-bold tabular-nums transition-all cursor-pointer ${
                              isActive
                                ? 'bg-teal-600 dark:bg-teal-400 text-white dark:text-slate-950 border-teal-600 dark:border-teal-400 shadow-xs'
                                : isExcluded
                                ? 'bg-slate-100 dark:bg-slate-900 text-slate-400 border-slate-200 dark:border-slate-800 line-through opacity-60'
                                : 'bg-slate-50 dark:bg-[#091218] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-teal-500'
                            }`}
                          >
                            {pg}
                            {flagInfo && flagInfo.unfixed > 0 && (
                              <span
                                aria-label={`Page ${pg} has ${flagInfo.unfixed} flagged issue`}
                                className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-500 ring-2 ring-white dark:ring-[#0e1820]"
                              />
                            )}
                            {flagInfo && flagInfo.unfixed === 0 && flagInfo.fixed > 0 && (
                              <span
                                aria-label={`Page ${pg} issues resolved`}
                                className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#0e1820]"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Primary CTA pinned inside left rail */}
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <button
                    type="button"
                    onClick={handleSkipToPayment}
                    className="w-full py-3 px-4 rounded-md bg-teal-600 hover:bg-teal-700 dark:bg-teal-400 dark:hover:bg-teal-300 text-white dark:text-slate-950 font-bold text-sm btn-press flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <span>Continue to Payment</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <p className="text-[11px] text-center text-slate-500 dark:text-slate-400">
                    Bulk, privacy &amp; order merge on next step
                  </p>
                </div>
              </motion.div>
            )
          )}
        </motion.aside>

        {/* RIGHT FULL-WIDTH WORKSPACE: Scanning Loader -> Big Zoomable Preview + Spelling Approvals Below */}
        <AnimatePresence mode="wait">
          {doc && stage === 'scanning' && (
            <motion.section
              key="ai-scanning-wide"
              initial={{ opacity: 0, x: 32 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ type: 'spring', stiffness: 280, damping: 28 }}
              className="flex-1 min-w-0 relative overflow-hidden rounded-lg border border-sky-300/40 dark:border-sky-400/25 bg-blue-loader-surface min-h-[460px] flex items-center justify-center p-10 text-center"
            >
              <div className="blue-loader-sweep pointer-events-none absolute inset-0" />
              <div className="relative z-10 flex flex-col items-center gap-4 max-w-md">
                <div className="w-16 h-16 rounded-lg bg-white/90 dark:bg-[#0d1c26]/90 border border-teal-400/40 shadow-[0_0_32px_rgba(20,184,166,0.35)] flex items-center justify-center">
                  <ScanSearch className="w-8 h-8 text-teal-600 dark:text-teal-300 animate-pulse" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                    Running AI Pre-Flight &amp; Spell Check…
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-sky-100/80">
                    Inspecting {doc.pageCount} pages for typos, gutter margins, orientation &amp; print clarity
                  </p>
                </div>
                <div className="w-64 h-1.5 rounded-full bg-slate-300/60 dark:bg-white/10 overflow-hidden">
                  <motion.div
                    initial={{ x: '-100%' }}
                    animate={{ x: '100%' }}
                    transition={{ repeat: Infinity, duration: 0.85, ease: 'easeInOut' }}
                    className="h-full w-1/2 rounded-full bg-gradient-to-r from-sky-400 via-teal-400 to-emerald-400"
                  />
                </div>
              </div>
            </motion.section>
          )}

          {doc && stage === 'review' && (
            <motion.section
              key="ai-review-wide"
              initial={{ opacity: 0, x: 36 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ type: 'spring', stiffness: 250, damping: 28, delay: 0.05 }}
              className="flex-1 min-w-0 space-y-5"
            >
              {/* 1. BIG ZOOMABLE DOCUMENT PREVIEW */}
              <div className="rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0e1820] overflow-hidden shadow-[0_14px_40px_-24px_rgba(15,23,42,0.3)]">
                {/* Preview Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#091218]">
                  {/* Page Controls */}
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 hidden sm:inline">
                      Preview
                    </span>
                    <div className="flex items-center gap-1 text-xs font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                      <button
                        type="button"
                        disabled={activePage <= 1}
                        onClick={() => setActivePage((p) => Math.max(1, p - 1))}
                        aria-label="Previous page"
                        className="w-8 h-8 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e1820] flex items-center justify-center hover:border-teal-500 disabled:opacity-35 cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="px-2 min-w-[60px] text-center">
                        {activePage} / {doc.pageCount}
                      </span>
                      <button
                        type="button"
                        disabled={activePage >= doc.pageCount}
                        onClick={() => setActivePage((p) => Math.min(doc.pageCount, p + 1))}
                        aria-label="Next page"
                        className="w-8 h-8 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e1820] flex items-center justify-center hover:border-teal-500 disabled:opacity-35 cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Zoom Controls */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.max(70, z - 15))}
                      aria-label="Zoom out"
                      className="w-8 h-8 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e1820] flex items-center justify-center text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer"
                    >
                      <ZoomOut className="w-4 h-4" />
                    </button>
                    <span className="min-w-[50px] text-center text-xs font-bold tabular-nums text-slate-700 dark:text-slate-200">
                      {zoom}%
                    </span>
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.min(175, z + 15))}
                      aria-label="Zoom in"
                      className="w-8 h-8 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e1820] flex items-center justify-center text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer"
                    >
                      <ZoomIn className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setZoom(100)}
                      aria-label="Reset zoom"
                      title="Fit 100%"
                      className="px-2.5 h-8 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e1820] flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:border-teal-500 cursor-pointer"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Fit</span>
                    </button>
                  </div>

                  {/* Quick Page Actions */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleRotate}
                      className="px-2.5 h-8 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e1820] hover:border-teal-500 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      <span className="hidden xl:inline">Rotate</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleToggleAutoFit}
                      className={`px-2.5 h-8 rounded-md border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                        doc.croppedBorders
                          ? 'bg-teal-50 dark:bg-teal-950/50 border-teal-500 text-teal-800 dark:text-teal-300'
                          : 'bg-white dark:bg-[#0e1820] border-slate-200 dark:border-slate-700 hover:border-teal-500 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <Crop className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                      <span className="hidden sm:inline">{doc.croppedBorders ? 'Margins Fitted' : 'Fit Margin'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleToggleExcludePage}
                      className={`px-2.5 h-8 rounded-md border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                        isCurrentPageExcluded
                          ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-500 text-sky-800 dark:text-sky-300'
                          : 'bg-white dark:bg-[#0e1820] border-slate-200 dark:border-slate-700 hover:border-sky-500 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {isCurrentPageExcluded ? (
                        <>
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Restore</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                          <span className="hidden sm:inline">Skip Pg</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Scrollable Large Page Stage */}
                <div
                  ref={previewScrollRef}
                  className="relative w-full min-h-[460px] max-h-[68vh] overflow-auto bg-slate-100/95 dark:bg-[#060c11] p-5 sm:p-8 flex items-start justify-center"
                >
                  {isRealImage && objectUrl ? (
                    <motion.div
                      animate={{
                        rotate: doc.rotation,
                        opacity: isCurrentPageExcluded ? 0.35 : 1,
                      }}
                      transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                      style={{ width: `${Math.round(5.4 * zoom)}px` }}
                      className="max-w-none bg-white rounded-xs shadow-2xl border border-slate-200 overflow-hidden shrink-0"
                    >
                      <img
                        src={objectUrl}
                        alt={doc.name}
                        className="w-full h-auto block object-contain"
                      />
                    </motion.div>
                  ) : isRealPdf && objectUrl ? (
                    <div
                      style={{ width: `${Math.round(6.6 * zoom)}px` }}
                      className="max-w-none shrink-0 bg-white rounded-xs shadow-2xl border border-slate-200 overflow-hidden"
                    >
                      <iframe
                        src={`${objectUrl}#page=${activePage}`}
                        title={doc.name}
                        className="w-full h-[640px] border-0"
                      />
                    </div>
                  ) : (
                    /* Rich Readable A4 Document Sheet with Live Spelling Highlights & In-Place Fixes */
                    <motion.div
                      animate={{
                        rotate: doc.rotation,
                        opacity: isCurrentPageExcluded ? 0.35 : 1,
                      }}
                      transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                      style={{
                        width: `${Math.round(5.8 * zoom)}px`,
                        fontSize: `${Math.max(10, Math.round(0.14 * zoom))}px`,
                      }}
                      className={`relative shrink-0 aspect-[210/297] rounded-xs bg-white text-slate-900 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.45)] border transition-all ${
                        doc.croppedBorders
                          ? 'border-teal-500 p-[7%]'
                          : activePageIssues.some(
                              ({ idx }) =>
                                !fixedIssueIndexes.includes(idx) && !ignoredIssueIndexes.includes(idx)
                            )
                          ? 'border-amber-400 p-[5.5%]'
                          : 'border-slate-200 p-[6.5%]'
                      }`}
                    >
                      {/* Printable Margin Guide */}
                      <div
                        className={`w-full h-full border border-dashed flex flex-col justify-between p-[5%] transition-colors ${
                          doc.croppedBorders ? 'border-teal-500/70' : 'border-slate-300/80'
                        }`}
                      >
                        {pageData && (
                          <>
                            <div className="space-y-4">
                              {/* Running Header */}
                              <div className="flex items-center justify-between text-[0.68em] font-bold tracking-[0.14em] uppercase text-slate-400 pb-2 border-b border-slate-200">
                                <span>{pageData.headerLeft}</span>
                                <span>{pageData.headerRight}</span>
                              </div>

                              {/* Content Sections */}
                              {pageData.sections
                                .filter((s) => s.kind !== 'footer')
                                .map((section) => {
                                  const sectionHasFocused = activePageIssues.some(
                                    ({ issue, idx }) =>
                                      issue.highlightZone === section.zone &&
                                      focusedIssueIdx === idx
                                  );

                                  if (section.kind === 'heading') {
                                    return (
                                      <h2
                                        key={section.zone}
                                        className="text-[1.45em] font-extrabold tracking-tight text-slate-900 leading-tight"
                                      >
                                        {renderSectionText(section.text, section.zone)}
                                      </h2>
                                    );
                                  }

                                  if (section.kind === 'subtitle') {
                                    return (
                                      <p
                                        key={section.zone}
                                        className={`text-[0.95em] font-semibold text-teal-800 leading-snug ${
                                          sectionHasFocused ? 'rounded-xs' : ''
                                        }`}
                                      >
                                        {renderSectionText(section.text, section.zone)}
                                      </p>
                                    );
                                  }

                                  if (section.kind === 'equation') {
                                    return (
                                      <div
                                        key={section.zone}
                                        className={`my-2 p-3 rounded-xs border font-mono text-[0.88em] text-center transition-all ${
                                          doc.croppedBorders
                                            ? 'bg-teal-50/70 border-teal-400 text-teal-950'
                                            : sectionHasFocused
                                            ? 'bg-amber-50 border-amber-500 text-slate-950 shadow-[0_0_0_3px_rgba(245,158,11,0.22)]'
                                            : 'bg-slate-50 border-slate-200 text-slate-800'
                                        }`}
                                      >
                                        {renderSectionText(section.text, section.zone)}
                                      </div>
                                    );
                                  }

                                  return (
                                    <div key={section.zone} className="space-y-1">
                                      {section.label && (
                                        <div className="text-[0.72em] font-bold uppercase tracking-wider text-slate-500">
                                          {section.label}
                                        </div>
                                      )}
                                      <p className="text-[0.88em] leading-relaxed text-slate-700">
                                        {renderSectionText(section.text, section.zone)}
                                      </p>
                                    </div>
                                  );
                                })}

                              {/* Clean Visual Filler Diagram Box so A4 looks authentic */}
                              <div className="mt-2 rounded-xs bg-gradient-to-br from-teal-50/80 to-sky-50/70 border border-teal-200/70 p-4 flex items-center justify-between gap-3 text-[0.72em] text-teal-900/75">
                                <span className="font-semibold">
                                  {doc.croppedBorders
                                    ? 'Safe 12mm binding margin normalized'
                                    : '300 DPI print layout verified'}
                                </span>
                                <span className="font-mono text-[0.9em] text-teal-700/80">
                                  {preferences.format}
                                </span>
                              </div>
                            </div>

                            {/* Running Footer */}
                            {pageData.sections
                              .filter((s) => s.kind === 'footer')
                              .map((footer) => (
                                <div
                                  key={footer.zone}
                                  className="pt-2 border-t border-slate-200 text-[0.68em] text-slate-400 flex items-center justify-between"
                                >
                                  <span>{footer.text}</span>
                                  <span>PaperPal Pre-Flight</span>
                                </div>
                              ))}
                          </>
                        )}
                      </div>

                      {isCurrentPageExcluded && (
                        <div className="absolute inset-0 bg-slate-900/20 flex items-center justify-center">
                          <span className="px-3 py-1.5 rounded-md bg-slate-900 text-white text-xs font-bold uppercase tracking-wider">
                            Page Skipped
                          </span>
                        </div>
                      )}
                    </motion.div>
                  )}
                </div>
              </div>

              {/* 2. BELOW PREVIEW: AI Spelling & Issue Approvals (Click any item to locate & highlight inside preview!) */}
              <div className="rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0e1820] p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-md bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 flex items-center justify-center">
                      <SpellCheck className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-tight">
                        AI Spelling &amp; Pre-Flight Changes
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {!report || report.issues.length === 0
                          ? 'No spelling mistakes or margin warnings found'
                          : 'Click any item below to jump to its exact spot and highlight it in the preview above'}
                      </p>
                    </div>
                  </div>

                  {report && report.issues.length > 0 && unfixedCount > 0 && (
                    <button
                      type="button"
                      onClick={handleApplyAllFixes}
                      className="px-4 py-2 rounded-md bg-teal-600 hover:bg-teal-700 dark:bg-teal-400 dark:hover:bg-teal-300 text-white dark:text-slate-950 text-xs font-bold cursor-pointer transition-colors"
                    >
                      Approve All ({unfixedCount})
                    </button>
                  )}
                </div>

                {!report || report.issues.length === 0 ? (
                  <div className="p-4 rounded-md bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200/80 dark:border-teal-800/60 flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                    <div className="space-y-0.5 text-xs">
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        All {doc.pageCount} pages passed pre-flight checks
                      </div>
                      <p className="text-slate-600 dark:text-slate-300">
                        Spelling, resolution ({report?.resolutionDpi || 300} DPI), margins, and orientation are ready for {preferences.format} printing.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                    {report.issues.map((issue: PreFlightIssue, idx) => {
                      const isFixed = fixedIssueIndexes.includes(idx);
                      const isIgnored = ignoredIssueIndexes.includes(idx);
                      const isFocused = focusedIssueIdx === idx;
                      const pg = issue.pageNumber || 1;

                      return (
                        <div
                          key={issue.id || idx}
                          onClick={() => handleLocateIssue(idx)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleLocateIssue(idx);
                            }
                          }}
                          className={`p-4 rounded-md border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                            isFixed
                              ? 'bg-emerald-50/60 dark:bg-emerald-950/25 border-emerald-300 dark:border-emerald-800/70'
                              : isIgnored
                              ? 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 opacity-75'
                              : isFocused
                              ? 'bg-amber-50/80 dark:bg-amber-950/25 border-amber-400 dark:border-amber-500/80 ring-1 ring-amber-400/40'
                              : 'bg-sky-50/50 dark:bg-sky-950/20 border-sky-200 dark:border-sky-800/70 hover:border-teal-400'
                          }`}
                        >
                          <div className="space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2 flex-wrap">
                                {isFixed ? (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                ) : (
                                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                                )}
                                <span className="text-[11px] font-extrabold uppercase tracking-wide text-teal-700 dark:text-teal-300 tabular-nums">
                                  Page {pg}
                                </span>
                                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                  · {issue.type === 'typo' ? 'Spelling' : 'Margin'}
                                </span>
                              </div>

                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 dark:text-sky-300 shrink-0">
                                <LocateFixed className="w-3 h-3" />
                                <span>{isFocused ? 'Highlighted' : 'Locate'}</span>
                              </span>
                            </div>

                            <div className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                              {issue.title}
                            </div>

                            {issue.originalText && issue.replacementText ? (
                              <div className="p-2.5 rounded-xs bg-white/90 dark:bg-[#091218] border border-slate-200/80 dark:border-slate-700/80 text-xs flex flex-wrap items-center gap-x-2 gap-y-1 font-mono">
                                <span className="line-through decoration-rose-500 text-rose-700 dark:text-rose-300">
                                  {issue.originalText}
                                </span>
                                <span className="text-slate-400">→</span>
                                <span className="font-bold text-emerald-700 dark:text-emerald-300">
                                  {issue.replacementText}
                                </span>
                              </div>
                            ) : (
                              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                                {issue.description}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center justify-end gap-2 pt-1">
                            {isFixed || isIgnored ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleUndoIssue(idx);
                                }}
                                className="px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-500 flex items-center gap-1 cursor-pointer"
                              >
                                <Undo2 className="w-3 h-3" />
                                <span>Undo {isFixed ? 'fix' : 'ignore'}</span>
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleIgnoreIssue(idx);
                                  }}
                                  className="px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                                >
                                  Ignore
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Approve change on page ${pg}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleApproveIssue(idx);
                                  }}
                                  className="px-3.5 py-1.5 rounded-md bg-teal-600 hover:bg-teal-700 dark:bg-teal-400 dark:hover:bg-teal-300 text-white dark:text-slate-950 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Approve Change</span>
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </div>

      {/* POP-OUT WINDOW: Ask to Run AI Pre-Flight Check or Skip */}
      <AnimatePresence>
        {doc && stage === 'prompt' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 10 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              className="w-full max-w-md overflow-hidden rounded-lg bg-white dark:bg-[#0e1820] border border-slate-200 dark:border-slate-700 shadow-2xl"
            >
              <div className="h-1 w-full bg-gradient-to-r from-sky-500 via-teal-500 to-sky-400" />
              <div className="p-6 space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-md bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 flex items-center justify-center shrink-0">
                      <ScanSearch className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
                        Run AI Pre-Flight Check?
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate max-w-[260px]">
                        {doc.name} · {doc.pageCount} pages
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleSkipToPayment}
                    aria-label="Skip check"
                    className="w-7 h-7 rounded-md flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  We'll slide your file deck left and open a full-size zoomable preview to highlight spelling mistakes and margin issues for one-click approval.
                </p>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleSkipToPayment}
                    className="sm:flex-1 py-2.5 px-4 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
                  >
                    Skip to Payment
                  </button>
                  <button
                    type="button"
                    onClick={handleRunAiCheck}
                    className="sm:flex-1 py-2.5 px-4 rounded-md bg-teal-600 hover:bg-teal-700 dark:bg-teal-400 dark:hover:bg-teal-300 text-white dark:text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Run AI Check</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
