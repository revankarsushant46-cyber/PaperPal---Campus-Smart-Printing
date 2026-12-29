import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import type { Shop, PrintPreferences, UploadedDoc, PreFlightReport, PreFlightIssue } from '../types';
import { runPreflightScan } from '../services/preflightService';
import { SAMPLE_DOCUMENTS } from '../data/mockShops';
import { IS_DEV_MODE } from '../utils/envConfig';
import {
  findDemoPdfFlagsByName,
  type DemoPdfSpellingFlag,
} from '../utils/demoPdfCatalog';
import { formatPreferenceSummary } from '../utils/printOptions';
import {
  calculatePrintEstimate,
  formatRupees,
  formatUnitRate,
} from '../utils/pricing';
import { buildPreviewPage } from '../utils/documentPreviewModel';
import {
  RealPdfCanvas,
  detectPdfPageCount,
  type PdfWordHighlight,
  type FocusedPdfRect,
} from './RealPdfCanvas';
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
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ScanSearch,
  X,
  ZoomIn,
  ZoomOut,
  Maximize2,
  LocateFixed,
  Flag,
  Minus,
  Plus,
  Layers,
  AlertTriangle,
} from 'lucide-react';

export type UploadStage = 'empty' | 'prompt' | 'scanning' | 'review';

export interface UploadReviewSession {
  doc: UploadedDoc;
  report: PreFlightReport | null;
  stage: UploadStage;
  activePage: number;
  focusedIssueIdx: number | null;
  blobUrl: string | null;
  staticPdfUrl: string | null;
  simulateFlag?: string;
}

interface UploadPreFlightViewProps {
  shop: Shop;
  preferences: PrintPreferences;
  onProceedToPayment: (doc: UploadedDoc, prefs: PrintPreferences, session: UploadReviewSession) => void;
  onBack: () => void;
  initialSession?: UploadReviewSession | null;
  onSessionChange?: (session: UploadReviewSession | null) => void;
  backActionRef?: React.MutableRefObject<(() => boolean) | null>;
}

type Stage = UploadStage;

function renderHighlightedExcerpt(excerpt: string, targetWord: string) {
  if (!targetWord) return excerpt;
  const idx = excerpt.toLowerCase().indexOf(targetWord.toLowerCase());
  if (idx === -1) return excerpt;
  const before = excerpt.slice(0, idx);
  const match = excerpt.slice(idx, idx + targetWord.length);
  const after = excerpt.slice(idx + targetWord.length);
  return (
    <>
      {before}
      <mark className="px-1 py-0.5 rounded-xs bg-amber-300/95 dark:bg-amber-400/90 text-slate-950 font-extrabold underline decoration-wavy decoration-rose-600 underline-offset-2 ring-1 ring-amber-500/70">
        {match}
      </mark>
      {after}
    </>
  );
}

export const UploadPreFlightView: React.FC<UploadPreFlightViewProps> = ({
  shop,
  preferences,
  onProceedToPayment,
  onBack,
  initialSession,
  onSessionChange,
  backActionRef,
}) => {
  const [doc, setDoc] = useState<UploadedDoc | null>(() => initialSession?.doc ?? null);
  const [stage, setStage] = useState<Stage>(() =>
    initialSession?.stage === 'review' ? 'review' : 'empty'
  );
  const [simulateFlag, setSimulateFlag] = useState<string | undefined>(
    () => initialSession?.simulateFlag
  );
  const [report, setReport] = useState<PreFlightReport | null>(() => initialSession?.report ?? null);
  const [activePage, setActivePage] = useState<number>(() => initialSession?.activePage ?? 1);
  const [focusedIssueIdx, setFocusedIssueIdx] = useState<number | null>(
    () => initialSession?.focusedIssueIdx ?? null
  );
  const [slideDir, setSlideDir] = useState<1 | -1>(1);
  const [isDragging, setIsDragging] = useState(false);
  const [zoom, setZoom] = useState<number>(100);
  const [blobUrl, setBlobUrl] = useState<string | null>(() => initialSession?.blobUrl ?? null);
  const [staticPdfUrl, setStaticPdfUrl] = useState<string | null>(
    () => initialSession?.staticPdfUrl ?? null
  );
  const [copies, setCopies] = useState<number>(() => Math.max(1, preferences.copies || 1));
  const [isBulkMode, setIsBulkMode] = useState<boolean>(() => Boolean(preferences.isBulkMode));
  const [bulkCopies, setBulkCopies] = useState<number>(() =>
    preferences.isBulkMode && (preferences.bulkCopies ?? 0) > 0 ? Math.max(1, preferences.bulkCopies!) : 2
  );
  const [showBulkConfirmModal, setShowBulkConfirmModal] = useState(false);

  const previewScrollRef = useRef<HTMLDivElement | null>(null);
  const [previewScrollNode, setPreviewScrollNode] = useState<HTMLDivElement | null>(null);
  const setPreviewContainerRef = useCallback((node: HTMLDivElement | null) => {
    previewScrollRef.current = node;
    setPreviewScrollNode(node);
  }, []);
  const highlightedElRef = useRef<HTMLElement | null>(null);
  const lastScrolledFlagKeyRef = useRef<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, []);

  // Keep parent review session synced so returning Back from Payment restores the review screen directly
  useEffect(() => {
    if (!onSessionChange) return;
    if (doc && stage === 'review') {
      onSessionChange({
        doc,
        report,
        stage,
        activePage,
        focusedIssueIdx,
        blobUrl,
        staticPdfUrl,
        simulateFlag,
      });
    } else if (stage === 'empty') {
      onSessionChange(null);
    }
  }, [doc, report, stage, activePage, focusedIssueIdx, blobUrl, staticPdfUrl, simulateFlag, onSessionChange]);

  // Attach trackpad pinch-to-zoom & Ctrl/Meta+scroll wheel zoom reliably via mounted DOM node state
  useEffect(() => {
    if (!previewScrollNode) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        e.stopPropagation();
        setZoom((prev) => {
          const delta = -e.deltaY * 0.55;
          return Math.round(Math.max(60, Math.min(220, prev + delta)));
        });
      }
    };

    previewScrollNode.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      previewScrollNode.removeEventListener('wheel', handleWheel);
    };
  }, [previewScrollNode]);

  // Scroll inside the preview stage container ONLY when a non-PDF synthetic fallback highlight changes (never on zoom)
  useEffect(() => {
    if (
      stage === 'review' &&
      focusedIssueIdx !== null &&
      highlightedElRef.current &&
      previewScrollRef.current
    ) {
      const flagKey = `fallback:${activePage}:${focusedIssueIdx}`;
      if (lastScrolledFlagKeyRef.current === flagKey) return;
      lastScrolledFlagKeyRef.current = flagKey;

      const timer = window.setTimeout(() => {
        const container = previewScrollRef.current;
        const target = highlightedElRef.current;
        if (!container || !target) return;
        const cRect = container.getBoundingClientRect();
        const tRect = target.getBoundingClientRect();
        const nextTop =
          container.scrollTop + (tRect.top - cRect.top) - cRect.height / 2 + tRect.height / 2;
        const nextLeft =
          container.scrollLeft + (tRect.left - cRect.left) - cRect.width / 2 + tRect.width / 2;
        container.scrollTo({
          top: Math.max(0, nextTop),
          left: Math.max(0, nextLeft),
          behavior: 'smooth',
        });
      }, 90);
      return () => window.clearTimeout(timer);
    }
  }, [stage, activePage, focusedIssueIdx]);

  // Internal-only scroll handler for real PDF canvas highlights — skips when only zoom changed!
  const handleFocusedPdfRectChange = useCallback(
    (rect: FocusedPdfRect | null) => {
      if (!rect || !previewScrollRef.current || focusedIssueIdx === null) return;
      const flagKey = `pdf:${activePage}:${focusedIssueIdx}:${rect.id}`;
      if (lastScrolledFlagKeyRef.current === flagKey) return;
      lastScrolledFlagKeyRef.current = flagKey;

      const container = previewScrollRef.current;
      // Add container padding offset (p-6 = 24px on desktop, p-4 = 16px on mobile)
      const paddingTop = window.innerWidth >= 640 ? 24 : 16;
      const nextTop = rect.top + paddingTop - container.clientHeight / 2 + rect.height / 2;
      container.scrollTo({
        top: Math.max(0, nextTop),
        behavior: 'smooth',
      });
    },
    [activePage, focusedIssueIdx]
  );

  const activePreviewUrl = blobUrl || staticPdfUrl;
  const demoFlags = useMemo<DemoPdfSpellingFlag[] | null>(() => {
    if (!doc) return null;
    return findDemoPdfFlagsByName(doc.name);
  }, [doc]);

  const selectDocument = (
    newDoc: UploadedDoc,
    opts?: { flag?: string; objectUrl?: string | null; staticUrl?: string | null }
  ) => {
    if (blobUrl) {
      URL.revokeObjectURL(blobUrl);
    }
    setBlobUrl(opts?.objectUrl || null);
    setStaticPdfUrl(opts?.staticUrl || null);
    const resolvedUrl = opts?.objectUrl || opts?.staticUrl || undefined;
    setDoc(resolvedUrl ? { ...newDoc, previewUrl: resolvedUrl } : newDoc);
    setSimulateFlag(opts?.flag);
    setReport(null);
    setFocusedIssueIdx(null);
    setActivePage(1);
    setZoom(100);
    setStage('prompt');
  };

  const handleFileInput = (file?: File | null) => {
    if (!file) return;
    const guessedPages = /report|manual|thesis/i.test(file.name)
      ? 6
      : /resume|cv/i.test(file.name)
      ? 1
      : 4;
    const url =
      file.type.startsWith('image/') || file.type === 'application/pdf'
        ? URL.createObjectURL(file)
        : null;
    selectDocument(
      {
        id: `doc-${Date.now()}`,
        name: file.name,
        size: file.size < 1024 * 1024
          ? `${Math.max(1, Math.round(file.size / 1024))} KB`
          : `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
        fileType: file.type || 'application/pdf',
        pageCount: guessedPages,
        rotation: 0,
        croppedBorders: false,
        excludedPages: [],
      },
      { objectUrl: url, staticUrl: null }
    );
    if (url && file.type === 'application/pdf') {
      detectPdfPageCount(url).then((realCount) => {
        if (realCount && realCount > 0) {
          setDoc((prev) =>
            prev && prev.previewUrl === url ? { ...prev, pageCount: realCount } : prev
          );
        }
      });
    }
  };

  const handleSelectSample = (sample: (typeof SAMPLE_DOCUMENTS)[number]) => {
    const flag = sample.hasTypoIssue ? 'typo_warning' : undefined;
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
      { flag, objectUrl: null, staticUrl: sample.pdfUrl }
    );
  };

  const handleRunAiCheck = async () => {
    if (!doc) return;
    setStage('scanning');
    setFocusedIssueIdx(null);
    const minDelay = new Promise((res) => setTimeout(res, 850));

    try {
      const matchedDemoFlags = findDemoPdfFlagsByName(doc.name);
      if (matchedDemoFlags !== null) {
        // Real demo PDF: strictly flag-only spelling locations matching the actual PDF file text
        await minDelay;
        const flagIssues: PreFlightIssue[] = matchedDemoFlags.map((f) => ({
          id: f.id,
          type: 'typo',
          severity: 'warning',
          pageNumber: f.pageNumber,
          title: `Possible typo: "${f.misspelledWord}"`,
          description: `${f.section} · ${f.lineLabel} — ${f.note}`,
          suggestedFix: 'Flagged for your review only — update the original file before printing if needed.',
          originalText: f.misspelledWord,
        }));
        const demoReport: PreFlightReport = {
          passed: flagIssues.length === 0,
          scannedAt: new Date().toISOString(),
          pageCount: doc.pageCount,
          detectedCoverTitle: doc.name.replace(/\.[^/.]+$/, '').replace(/_/g, ' '),
          resolutionDpi: 300,
          hasBleed: true,
          autoNormalized: false,
          issues: flagIssues,
        };
        setReport(demoReport);
        if (flagIssues.length > 0) {
          setActivePage(flagIssues[0].pageNumber || 1);
          setFocusedIssueIdx(0);
        } else {
          setActivePage(1);
        }
        setStage('review');
        return;
      }

      const [result] = await Promise.all([
        runPreflightScan(doc.name, doc.pageCount, simulateFlag),
        minDelay,
      ]);
      // Strip any replacement suggestions so spelling review stays strictly flag-only
      const flagOnlyResult: PreFlightReport = {
        ...result,
        issues: result.issues.map((iss) =>
          iss.type === 'typo'
            ? {
                ...iss,
                replacementText: undefined,
                title: iss.originalText ? `Possible typo: "${iss.originalText}"` : iss.title,
                suggestedFix: 'Flagged for review only — edit your original document before printing if needed.',
              }
            : iss
        ),
      };
      setReport(flagOnlyResult);
      if (flagOnlyResult.issues.length > 0) {
        const firstPg = Math.min(doc.pageCount, flagOnlyResult.issues[0].pageNumber || 1);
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

  const handleOpenReviewWithoutScan = () => {
    if (!doc) return;
    setReport(null);
    setFocusedIssueIdx(null);
    setActivePage(1);
    setStage('review');
  };

  const handleProceedWithPricing = () => {
    if (!doc) return;
    const updatedDoc = report ? { ...doc, preflight: report } : doc;
    const effectivePageCount = Math.max(1, doc.pageCount - (doc.excludedPages?.length || 0));
    const directCopies = Math.max(1, copies);
    const activeBulkCopies = canUseBulk && isBulkMode ? Math.max(1, bulkCopies) : 0;
    const session: UploadReviewSession = {
      doc: updatedDoc,
      report,
      stage: stage === 'review' ? 'review' : 'empty',
      activePage,
      focusedIssueIdx,
      blobUrl,
      staticPdfUrl,
      simulateFlag,
    };
    onProceedToPayment(
      updatedDoc,
      {
        ...preferences,
        pageCount: effectivePageCount,
        copies: directCopies,
        bulkCopies: activeBulkCopies,
        isBulkMode: activeBulkCopies > 0,
      },
      session
    );
  };

  const handleLocateIssue = (idx: number, direction?: 1 | -1) => {
    if (!doc || !report) return;
    const issue = report.issues[idx];
    const targetPage = Math.min(doc.pageCount, issue?.pageNumber || 1);
    if (direction) {
      setSlideDir(direction);
    } else if (focusedIssueIdx !== null) {
      setSlideDir(idx >= focusedIssueIdx ? 1 : -1);
    } else {
      setSlideDir(1);
    }
    lastScrolledFlagKeyRef.current = null;
    setActivePage(targetPage);
    setFocusedIssueIdx(idx);
  };

  const handleStepFlag = (delta: 1 | -1) => {
    if (!report || report.issues.length === 0) return;
    const len = report.issues.length;
    const current = focusedIssueIdx ?? 0;
    const nextIdx = (current + delta + len) % len;
    handleLocateIssue(nextIdx, delta);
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

  const handleResetDocument = useCallback(() => {
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    lastScrolledFlagKeyRef.current = null;
    setBlobUrl(null);
    setStaticPdfUrl(null);
    setDoc(null);
    setReport(null);
    setFocusedIssueIdx(null);
    setZoom(100);
    setStage('empty');
    onSessionChange?.(null);
  }, [blobUrl, onSessionChange]);

  // Register unified Back button handler so Header Back button steps: review -> empty -> shop_details
  useEffect(() => {
    if (!backActionRef) return;
    backActionRef.current = () => {
      if (stage !== 'empty') {
        handleResetDocument();
        return true;
      }
      return false;
    };
    return () => {
      backActionRef.current = null;
    };
  }, [backActionRef, stage, handleResetDocument]);

  const handleHeaderOrPageBack = () => {
    if (stage !== 'empty') {
      handleResetDocument();
    } else {
      onBack();
    }
  };

  const isCurrentPageExcluded = Boolean(doc?.excludedPages?.includes(activePage));
  const printablePageCount = doc
    ? Math.max(1, doc.pageCount - (doc.excludedPages?.length || 0))
    : 0;
  const directCopies = Math.max(1, copies);
  const canUseBulk = preferences.printType === 'bw' || preferences.printType === 'color';
  const activeBulkCopies = canUseBulk && isBulkMode ? Math.max(1, bulkCopies) : 0;
  const totalCopies = directCopies + activeBulkCopies;
  const liveEstimate = useMemo(
    () =>
      calculatePrintEstimate(shop, {
        ...preferences,
        pageCount: Math.max(1, printablePageCount),
        copies: directCopies,
        bulkCopies: activeBulkCopies,
        isBulkMode: activeBulkCopies > 0,
      }),
    [shop, preferences, printablePageCount, directCopies, activeBulkCopies]
  );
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

  const flaggedPageCounts = useMemo(() => {
    const map = new Map<number, number>();
    report?.issues.forEach((issue) => {
      const pg = issue.pageNumber || 1;
      map.set(pg, (map.get(pg) || 0) + 1);
    });
    return map;
  }, [report]);

  const effectiveFocusedIdx = useMemo(() => {
    if (!report || report.issues.length === 0) return null;
    if (focusedIssueIdx !== null && focusedIssueIdx >= 0 && focusedIssueIdx < report.issues.length) {
      return focusedIssueIdx;
    }
    return 0;
  }, [report, focusedIssueIdx]);

  const focusedDemoFlag: DemoPdfSpellingFlag | null = useMemo(() => {
    if (!demoFlags || effectiveFocusedIdx === null) return null;
    return demoFlags[effectiveFocusedIdx] || null;
  }, [demoFlags, effectiveFocusedIdx]);

  const focusedGenericIssue: PreFlightIssue | null = useMemo(() => {
    if (demoFlags || !report || effectiveFocusedIdx === null) return null;
    return report.issues[effectiveFocusedIdx] || null;
  }, [demoFlags, report, effectiveFocusedIdx]);

  const totalFlags = report?.issues.length || 0;
  const isRealImage = Boolean(activePreviewUrl && doc?.fileType.startsWith('image/'));
  const isRealPdf = Boolean(activePreviewUrl && doc?.fileType === 'application/pdf');

  const activePdfHighlights: PdfWordHighlight[] = useMemo(() => {
    if (!report || !demoFlags) return [];
    return demoFlags
      .map((f, idx) => ({ f, idx }))
      .filter(({ f }) => f.pageNumber === activePage)
      .map(({ f, idx }) => ({
        id: f.id,
        word: f.misspelledWord,
        isFocused: focusedIssueIdx === idx,
      }));
  }, [report, demoFlags, activePage, focusedIssueIdx]);

  // Helper that ONLY highlights the flagged word/location inside non-PDF fallback previews
  const renderSectionText = (text: string, zone: string) => {
    const match = activePageIssues.find(
      ({ issue }) => issue.highlightZone === zone && issue.originalText && text.includes(issue.originalText)
    );
    if (!match) return text;
    const { issue, idx } = match;
    const target = issue.originalText || '';
    const isFocused = focusedIssueIdx === idx;
    const splitIdx = text.indexOf(target);
    if (splitIdx === -1) return text;
    return (
      <>
        {text.slice(0, splitIdx)}
        <mark
          ref={(el) => {
            if (isFocused) highlightedElRef.current = el;
          }}
          onClick={() => handleLocateIssue(idx)}
          className={`inline-block rounded-xs px-1 py-0.5 cursor-pointer transition-all ${
            isFocused
              ? 'bg-amber-300 text-slate-950 ring-2 ring-amber-500 font-bold'
              : 'bg-amber-100 text-slate-950 underline decoration-wavy decoration-rose-500 underline-offset-2'
          }`}
        >
          {target}
        </mark>
        {text.slice(splitIdx + target.length)}
      </>
    );
  };

  return (
    <div className="w-full space-y-4">
      {/* Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 w-full">
        <button
          type="button"
          onClick={handleHeaderOrPageBack}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/95 dark:bg-[#0e1820] border border-slate-200 dark:border-slate-800 hover:border-teal-400 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{stage !== 'empty' ? 'Back to Upload' : `Back to ${shop.name}`}</span>
        </button>

        <div className="flex items-center gap-3">
          {stage === 'review' && report && (
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
              {totalFlags === 0 ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  <span className="text-teal-700 dark:text-teal-300">No spelling mistakes flagged</span>
                </>
              ) : (
                <>
                  <Flag className="w-3.5 h-3.5" />
                  <span>
                    {totalFlags} spelling {totalFlags === 1 ? 'flag' : 'flags'} · review only
                  </span>
                </>
              )}
            </span>
          )}
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Step 3 of 4 · Upload &amp; Flag Review
          </span>
        </div>
      </div>

      {/* Adaptive Layout */}
      <div
        className={`w-full flex flex-col ${
          isSplitMode ? 'lg:flex-row lg:items-start gap-5' : 'gap-5'
        }`}
      >
        {/* LEFT / FULL-WIDTH UPLOAD DECK */}
        <motion.aside
          layout
          transition={{ type: 'spring', stiffness: 250, damping: 28, mass: 0.9 }}
          className={
            isSplitMode
              ? 'w-full lg:w-[300px] xl:w-[330px] shrink-0 overflow-hidden rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0e1820] shadow-[0_14px_40px_-24px_rgba(15,23,42,0.3)]'
              : 'w-full overflow-hidden rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0e1820] shadow-[0_18px_48px_-24px_rgba(15,23,42,0.3)]'
          }
        >
          <div className="h-1 w-full bg-gradient-to-r from-teal-500 via-sky-500 to-teal-400" />

          {!isSplitMode ? (
            <div className="p-6 sm:p-10 lg:p-12 space-y-7 w-full">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div className="space-y-1">
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    {doc ? 'Document ready for scan' : 'Upload your document'}
                  </h1>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    For <span className="font-semibold text-slate-700 dark:text-slate-200">{shop.name}</span> · {formatPreferenceSummary(preferences)}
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

              {/* Dropzone */}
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
                    ? `${doc.size} · ${doc.pageCount} ${doc.pageCount === 1 ? 'page' : 'pages'} · Click to replace`
                    : 'or click anywhere to browse from your device'}
                </p>
              </div>

              {/* Sample PDF Demo Files — Dev mode only (public link uses real user uploads) */}
              {IS_DEV_MODE ? (
                <div className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                      <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                      <span>Sample PDF Files (Dev Only)</span>
                    </div>
                    <span className="text-[11px] text-slate-400 hidden sm:inline">
                      2 PDFs contain spelling mistakes for flag-only detection; 1 is clean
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
                          <span>
                            {sample.pageCount} {sample.pageCount === 1 ? 'pg' : 'pgs'} · {sample.size}
                          </span>
                          {sample.hasTypoIssue ? (
                            <span className="font-semibold text-amber-700 dark:text-amber-400">
                              {sample.label}
                            </span>
                          ) : (
                            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                              {sample.label}
                            </span>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
                  Upload any real PDF, DOCX, or image from your device to run live pre-flight checks and print preview.
                </div>
              )}
            </div>
          ) : (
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
                        Uploaded PDF
                      </div>
                      <h2 className="text-sm font-extrabold text-slate-900 dark:text-white break-words leading-snug mt-0.5">
                        {doc.name}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-1">
                        {doc.size} · {printablePageCount}/{doc.pageCount} {doc.pageCount === 1 ? 'pg' : 'pgs'}
                      </p>
                    </div>
                  </div>

                  {/* Quick Spec Badges */}
                  <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-[#091218] border border-slate-200/70 dark:border-slate-800 rounded-md px-2.5 py-2 leading-snug">
                    {formatPreferenceSummary(preferences)}
                  </div>

                  {/* Re-scan / Replace */}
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

                {/* Page Jumper */}
                {stage === 'review' && (
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <span>Pages ({doc.pageCount})</span>
                      {flaggedPageCounts.size > 0 && (
                        <span className="text-amber-600 dark:text-amber-400 normal-case font-semibold">
                          Dots = flags
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-5 sm:grid-cols-7 lg:grid-cols-4 gap-1.5">
                      {Array.from({ length: doc.pageCount }, (_, idx) => {
                        const pg = idx + 1;
                        const count = flaggedPageCounts.get(pg) || 0;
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
                            {count > 0 && (
                              <span
                                aria-label={`Page ${pg} has ${count} spelling flags`}
                                className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-500 ring-2 ring-white dark:ring-[#0e1820]"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Copies, Bulk Mode & Final Price Calculation (after page detection) */}
                {stage === 'review' && (
                  <div
                    data-testid="upload-pricing-panel"
                    className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3.5"
                  >
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <span className="text-slate-500 dark:text-slate-400">
                        {printablePageCount} {printablePageCount === 1 ? 'page' : 'pages'} × {formatUnitRate(liveEstimate.unitRate)}/pg
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {formatUnitRate(Number((liveEstimate.unitRate * Math.max(1, printablePageCount)).toFixed(2)))} / copy
                      </span>
                    </div>

                    {/* Direct Print Copies Stepper */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Direct Print Copies
                        </label>
                        <span className="text-[10px] font-medium text-slate-400 tabular-nums">
                          {formatUnitRate(liveEstimate.unitRate)}/pg base rate
                        </span>
                      </div>
                      <div className="flex items-center justify-between h-10 bg-slate-100 dark:bg-[#091218] rounded-lg border border-slate-200 dark:border-slate-700 px-1">
                        <button
                          type="button"
                          aria-label="Decrease copies"
                          disabled={directCopies <= 1}
                          onClick={() => setCopies((prev) => Math.max(1, prev - 1))}
                          className="w-8 h-8 rounded-md bg-white dark:bg-[#0e1820] border border-slate-200/80 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 disabled:opacity-35 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            aria-label="Direct print copies"
                            value={directCopies}
                            onChange={(e) => {
                              const digits = e.target.value.replace(/[^0-9]/g, '');
                              const parsed = parseInt(digits, 10);
                              setCopies(isNaN(parsed) ? 1 : Math.max(1, Math.min(999, parsed)));
                            }}
                            className="w-11 text-center text-sm font-extrabold text-slate-900 dark:text-white bg-transparent focus:outline-hidden tabular-nums"
                          />
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {directCopies === 1 ? 'print' : 'prints'}
                          </span>
                        </div>
                        <button
                          type="button"
                          aria-label="Increase copies"
                          onClick={() => setCopies((prev) => Math.min(999, prev + 1))}
                          className="w-8 h-8 rounded-md bg-white dark:bg-[#0e1820] border border-slate-200/80 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Additional Bulk Xerox Mode Toggle */}
                    {canUseBulk && (
                      <div
                        className={`p-3 rounded-lg border transition-colors space-y-2.5 ${
                          isBulkMode
                            ? 'bg-teal-50/70 dark:bg-teal-950/35 border-teal-300 dark:border-teal-700/80'
                            : 'bg-slate-50 dark:bg-[#091218] border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <Layers className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                                Add Bulk Xerox Copies
                              </div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                                Extra copies at {formatUnitRate(liveEstimate.bulkRate)}/pg (up to 10 pgs/copy)
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={isBulkMode}
                            aria-label="Toggle Bulk Xerox Mode"
                            onClick={() => {
                              if (!isBulkMode) {
                                setShowBulkConfirmModal(true);
                              } else {
                                setIsBulkMode(false);
                              }
                            }}
                            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                              isBulkMode
                                ? 'bg-teal-600 dark:bg-teal-500 border-teal-600 dark:border-teal-400'
                                : 'bg-slate-200 dark:bg-slate-700 border-slate-300 dark:border-slate-600'
                            }`}
                          >
                            <span
                              className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform ${
                                isBulkMode ? 'translate-x-4' : 'translate-x-0.5'
                              }`}
                            />
                          </button>
                        </div>

                        {isBulkMode && (
                          <div className="space-y-2 pt-1">
                            <div className="flex items-center justify-between h-9 bg-white dark:bg-[#0e1820] rounded-md border border-teal-200 dark:border-teal-800/80 px-1">
                              <button
                                type="button"
                                aria-label="Decrease bulk xerox copies"
                                disabled={activeBulkCopies <= 1}
                                onClick={() => setBulkCopies((prev) => Math.max(1, prev - 1))}
                                className="w-7 h-7 rounded bg-slate-50 dark:bg-[#091218] border border-slate-200/80 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 disabled:opacity-35 cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <div className="flex items-center gap-1.5 text-xs tabular-nums">
                                <span className="font-extrabold text-teal-700 dark:text-teal-300">
                                  +{activeBulkCopies}
                                </span>
                                <span className="text-slate-500 dark:text-slate-400">
                                  bulk {activeBulkCopies === 1 ? 'copy' : 'copies'}
                                </span>
                              </div>
                              <button
                                type="button"
                                aria-label="Increase bulk xerox copies"
                                onClick={() => setBulkCopies((prev) => Math.min(500, prev + 1))}
                                className="w-7 h-7 rounded bg-slate-50 dark:bg-[#091218] border border-slate-200/80 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {[2, 5, 10, 20].map((preset) => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() => setBulkCopies(preset)}
                                  className={`px-2 py-1 rounded text-[10px] font-bold border cursor-pointer tabular-nums ${
                                    activeBulkCopies === preset
                                      ? 'bg-teal-600 dark:bg-teal-400 text-white dark:text-slate-950 border-teal-600 dark:border-teal-400'
                                      : 'bg-white dark:bg-[#0e1820] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                                  }`}
                                >
                                  +{preset} bulk
                                </button>
                              ))}
                            </div>
                            <div className="text-[11px] font-semibold text-teal-800 dark:text-teal-300 tabular-nums">
                              Total: {totalCopies} copies ({directCopies} print + {activeBulkCopies} bulk xerox)
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Final Breakdown (Exact Decimals) */}
                    <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#091218] border border-slate-200/80 dark:border-slate-800 space-y-1.5 text-xs tabular-nums">
                      <div className="flex justify-between text-slate-600 dark:text-slate-300">
                        <span>Direct print ({directCopies}×)</span>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {formatRupees(liveEstimate.directPrintCost)}
                        </span>
                      </div>
                      {activeBulkCopies > 0 && (
                        <>
                          <div className="flex justify-between text-slate-600 dark:text-slate-300">
                            <span>Bulk xerox ({activeBulkCopies}×)</span>
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {formatRupees(liveEstimate.bulkPrintCost)}
                            </span>
                          </div>
                          {liveEstimate.bulkDiscount > 0 && (
                            <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
                              <span>Saved on bulk ({activeBulkCopies}×)</span>
                              <span>−{formatRupees(liveEstimate.bulkDiscount)}</span>
                            </div>
                          )}
                        </>
                      )}
                      {liveEstimate.bindingFee > 0 ? (
                        <div className="flex justify-between text-slate-600 dark:text-slate-300">
                          <span>
                            {preferences.binding === 'staple' ? 'Corner staple' : 'Spiral binding'} ({totalCopies}×)
                          </span>
                          <span className="font-semibold text-slate-900 dark:text-white">
                            +{formatRupees(liveEstimate.bindingFee)}
                          </span>
                        </div>
                      ) : (preferences.binding === 'staple' || preferences.binding === 'spiral') && printablePageCount <= 1 ? (
                        <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                          <span>{preferences.binding === 'staple' ? 'Corner staple' : 'Spiral binding'}</span>
                          <span className="font-semibold">Waived (1 page)</span>
                        </div>
                      ) : null}
                      {liveEstimate.privacyCoverFee > 0 && (
                        <div className="flex justify-between text-teal-700 dark:text-teal-300">
                          <span>Privacy cover &amp; OTP</span>
                          <span className="font-semibold">+{formatRupees(liveEstimate.privacyCoverFee)}</span>
                        </div>
                      )}
                      <div className="pt-2 mt-1 border-t border-slate-200 dark:border-slate-700/80 flex items-baseline justify-between">
                        <div>
                          <span className="font-bold text-slate-900 dark:text-white block">Final Total</span>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400">
                            {totalCopies} {totalCopies === 1 ? 'copy' : 'copies'}
                            {activeBulkCopies > 0 ? ` (${directCopies} print + ${activeBulkCopies} bulk)` : ''}
                          </span>
                        </div>
                        <span
                          data-testid="upload-final-total"
                          className="text-xl font-extrabold text-teal-700 dark:text-teal-400 leading-none"
                        >
                          {formatRupees(liveEstimate.totalPrice)}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Continue to Payment CTA */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <button
                    type="button"
                    onClick={handleProceedWithPricing}
                    className="w-full py-3 px-4 rounded-md bg-teal-600 hover:bg-teal-700 dark:bg-teal-400 dark:hover:bg-teal-300 text-white dark:text-slate-950 font-bold text-sm btn-press flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <span>
                      Pay {formatRupees(liveEstimate.totalPrice)}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <p className="text-[11px] text-center text-slate-500 dark:text-slate-400">
                    {report ? 'Flags do not block printing — continue whenever ready' : 'Exact price updated from detected page count'}
                  </p>
                </div>
              </motion.div>
            )
          )}
        </motion.aside>

        {/* RIGHT FULL-WIDTH WORKSPACE */}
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
                    Scanning PDF for spelling flags…
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-sky-100/80">
                    Locating misspelled words across {doc.pageCount} {doc.pageCount === 1 ? 'page' : 'pages'} without altering your file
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
              {/* 1. REAL PDF PREVIEW WITH LOCATION SPOTLIGHT BANNER */}
              <div className="rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0e1820] overflow-hidden shadow-[0_14px_40px_-24px_rgba(15,23,42,0.3)]">
                {/* Preview Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#091218]">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 hidden sm:inline">
                      {isRealPdf ? 'PDF Preview' : 'Preview'}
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

                  {/* Zoom Controls (also supports trackpad pinch & Ctrl/Meta + scroll) */}
                  <div className="flex items-center gap-1.5 select-none">
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.max(60, z - 15))}
                      aria-label="Zoom out"
                      className="w-8 h-8 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e1820] flex items-center justify-center text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer"
                    >
                      <ZoomOut className="w-4 h-4" />
                    </button>
                    <span
                      data-testid="pdf-zoom-readout"
                      className="min-w-[46px] text-center text-xs font-bold tabular-nums text-slate-700 dark:text-slate-200 select-none"
                    >
                      {zoom}%
                    </span>
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.min(220, z + 15))}
                      aria-label="Zoom in"
                      className="w-8 h-8 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e1820] flex items-center justify-center text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer"
                    >
                      <ZoomIn className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setZoom(100)}
                      aria-label="Reset zoom"
                      className="px-2.5 h-8 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e1820] flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:border-teal-500 cursor-pointer"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Fit</span>
                    </button>
                  </div>

                  {/* Quick Actions */}
                  <div className="flex items-center gap-1.5">
                    {!isRealPdf && (
                      <>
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
                          <span className="hidden sm:inline">Margins</span>
                        </button>
                      </>
                    )}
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

                {/* Top Flag Spotlight Carousel OR Green Verified Notch */}
                {!report ? (
                  <div className="px-4 sm:px-5 py-2.5 bg-slate-50 dark:bg-[#091218] border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                    <span>
                      Detected <strong className="text-slate-900 dark:text-white tabular-nums">{doc.pageCount} {doc.pageCount === 1 ? 'page' : 'pages'}</strong> · Select copies &amp; bulk mode on the left to calculate your final total
                    </span>
                  </div>
                ) : totalFlags === 0 ? (
                  <div
                    data-testid="verified-clean-notch"
                    className="px-4 sm:px-5 py-2.5 bg-emerald-50 dark:bg-emerald-950/45 border-b border-emerald-200/90 dark:border-emerald-800/70 flex items-center justify-center gap-2.5"
                  >
                    <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-600 dark:bg-emerald-500 text-white dark:text-emerald-950 text-xs font-extrabold tracking-tight shadow-xs">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Verified for spelling checks</span>
                    </span>
                    <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 hidden sm:inline">
                      0 issues flagged across {doc.pageCount} {doc.pageCount === 1 ? 'page' : 'pages'}
                    </span>
                  </div>
                ) : (
                  <div
                    data-testid="top-flag-spotlight"
                    className="relative overflow-hidden px-4 sm:px-5 py-3.5 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1 overflow-hidden">
                      <AnimatePresence mode="wait" initial={false}>
                        {focusedDemoFlag ? (
                          <motion.div
                            key={focusedDemoFlag.id}
                            initial={{ opacity: 0, x: slideDir * 36 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: slideDir * -36 }}
                            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                            className="space-y-1 min-w-0"
                          >
                            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 tabular-nums">
                              <LocateFixed className="w-3.5 h-3.5 shrink-0" />
                              <span className="text-amber-950 dark:text-amber-200">
                                Flag {(effectiveFocusedIdx ?? 0) + 1} of {totalFlags}
                              </span>
                              <span className="opacity-50">·</span>
                              <span>
                                Page {focusedDemoFlag.pageNumber} · {focusedDemoFlag.section} · {focusedDemoFlag.lineLabel}
                              </span>
                            </div>
                            <p className="text-xs sm:text-sm text-slate-900 dark:text-slate-100 leading-relaxed font-medium">
                              “{renderHighlightedExcerpt(focusedDemoFlag.excerpt, focusedDemoFlag.misspelledWord)}”
                            </p>
                          </motion.div>
                        ) : focusedGenericIssue ? (
                          <motion.div
                            key={focusedGenericIssue.id || focusedGenericIssue.title}
                            initial={{ opacity: 0, x: slideDir * 36 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: slideDir * -36 }}
                            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                            className="space-y-1 min-w-0"
                          >
                            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 tabular-nums">
                              <LocateFixed className="w-3.5 h-3.5 shrink-0" />
                              <span className="text-amber-950 dark:text-amber-200">
                                Flag {(effectiveFocusedIdx ?? 0) + 1} of {totalFlags}
                              </span>
                              <span className="opacity-50">·</span>
                              <span>Page {focusedGenericIssue.pageNumber || 1}</span>
                            </div>
                            <p className="text-xs sm:text-sm text-slate-900 dark:text-slate-100 font-semibold truncate">
                              {focusedGenericIssue.title}
                            </p>
                            {focusedGenericIssue.description && (
                              <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                                {focusedGenericIssue.description}
                              </p>
                            )}
                          </motion.div>
                        ) : null}
                      </AnimatePresence>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <span className="hidden xl:inline-block text-[11px] font-semibold text-amber-900/80 dark:text-amber-200/85 text-right leading-snug whitespace-nowrap">
                        Flagged only
                        <span className="block font-medium opacity-85">Edit in original file</span>
                      </span>
                      <div className="flex items-center gap-1.5">
                        {totalFlags > 1 && (
                          <button
                            type="button"
                            onClick={() => handleStepFlag(-1)}
                            aria-label="Previous flag"
                            data-testid="prev-flag-btn"
                            className="w-8 h-8 rounded-md border border-amber-300/90 dark:border-amber-700/80 bg-white/90 dark:bg-[#0e1820]/90 hover:border-amber-500 text-amber-800 dark:text-amber-200 flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleStepFlag(1)}
                          aria-label="Next flag"
                          data-testid="next-flag-btn"
                          className="h-8 px-3 rounded-md bg-amber-500 hover:bg-amber-600 dark:bg-amber-400 dark:hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                        >
                          <span>{totalFlags > 1 ? 'Next flag' : 'Spotlight'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Preview Stage (pinch/Ctrl+scroll zoom; safe horizontal overflow without left-edge clipping) */}
                <div
                  ref={setPreviewContainerRef}
                  className="relative w-full min-h-[500px] max-h-[72vh] overflow-auto bg-slate-100/95 dark:bg-[#060c11] p-4 sm:p-6"
                >
                  <div className="w-max min-w-full flex justify-center">
                    {isRealImage && activePreviewUrl ? (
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
                          src={activePreviewUrl}
                          alt={doc.name}
                          className="w-full h-auto block object-contain"
                        />
                      </motion.div>
                    ) : isRealPdf && activePreviewUrl ? (
                      <RealPdfCanvas
                        pdfUrl={activePreviewUrl}
                        pageNumber={activePage}
                        zoom={zoom}
                        rotation={doc.rotation}
                        isExcluded={isCurrentPageExcluded}
                        highlights={activePdfHighlights}
                        onSelectHighlight={(hlId) => {
                          if (!demoFlags) return;
                          const found = demoFlags.findIndex((f) => f.id === hlId);
                          if (found >= 0) handleLocateIssue(found);
                        }}
                        onFocusedRectChange={handleFocusedPdfRectChange}
                        onPageCountDetected={(numPages) => {
                          if (numPages > 0 && doc.pageCount !== numPages) {
                            setDoc((prev) => (prev ? { ...prev, pageCount: numPages } : prev));
                          }
                        }}
                      />
                    ) : (
                      /* Fallback preview only for non-PDF / DOCX files */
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
                        className="relative shrink-0 aspect-[210/297] rounded-xs bg-white text-slate-900 shadow-2xl border border-slate-200 p-[6.5%]"
                      >
                        <div className="w-full h-full border border-dashed border-slate-300/80 flex flex-col justify-between p-[5%]">
                          {pageData && (
                            <div className="space-y-4">
                              <div className="flex items-center justify-between text-[0.68em] font-bold tracking-[0.14em] uppercase text-slate-400 pb-2 border-b border-slate-200">
                                <span>{pageData.headerLeft}</span>
                                <span>{pageData.headerRight}</span>
                              </div>
                              {pageData.sections
                                .filter((s) => s.kind !== 'footer')
                                .map((section) => (
                                  <p key={section.zone} className="text-[0.88em] leading-relaxed text-slate-700">
                                    {renderSectionText(section.text, section.zone)}
                                  </p>
                                ))}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </div>
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </div>

      {/* Prompt Modal: Run Flag Check or Skip */}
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
                        Run AI Spelling Check?
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate max-w-[260px]">
                        {doc.name} · {doc.pageCount} {doc.pageCount === 1 ? 'page' : 'pages'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenReviewWithoutScan}
                    aria-label="Skip check and review price"
                    className="w-7 h-7 rounded-md flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  We'll open your real PDF side-by-side and flag any possible spelling mistakes with their exact page and line location — without modifying your document. Next, choose your copies &amp; bulk mode.
                </p>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleOpenReviewWithoutScan}
                    className="sm:flex-1 py-2.5 px-4 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
                  >
                    Skip Scan &amp; Set Copies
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

      {/* Bulk Xerox Mode Confirmation Popup */}
      <AnimatePresence>
        {showBulkConfirmModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setShowBulkConfirmModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ type: 'spring', stiffness: 380, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-lg bg-white dark:bg-[#0f1920] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
            >
              <div
                aria-hidden="true"
                className="h-1 w-full bg-gradient-to-r from-sky-500 via-teal-500 to-sky-400"
              />
              <div className="p-6 space-y-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-md bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
                      Enable Bulk Xerox Mode?
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                      Your <span className="font-semibold text-slate-900 dark:text-white">{directCopies} direct {directCopies === 1 ? 'print' : 'prints'}</span> stay at the standard base rate. Any <span className="font-semibold text-slate-900 dark:text-white">additional bulk copies</span> you add will be xeroxed in black and white at {formatUnitRate(liveEstimate.bulkRate)}/page (up to 10 pages per copy).
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowBulkConfirmModal(false)}
                    className="px-4 py-2 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsBulkMode(true);
                      setBulkCopies((prev) => Math.max(1, prev));
                      setShowBulkConfirmModal(false);
                    }}
                    className="px-4 py-2 rounded-md bg-teal-600 hover:bg-teal-700 dark:bg-teal-400 dark:hover:bg-teal-300 text-white dark:text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    Add Bulk Copies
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
