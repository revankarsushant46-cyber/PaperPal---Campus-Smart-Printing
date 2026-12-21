import React, { useState } from 'react';
import { Shop, PrintPreferences, UploadedDoc, PreFlightReport } from '../types';
import { runPreflightScan } from '../services/preflightService';
import { SAMPLE_DOCUMENTS } from '../data/mockShops';
import {
  UploadCloud,
  AlertTriangle,
  RotateCw,
  Crop,
  Trash2,
  RefreshCw,
  Shield,
  Layers,
  ArrowRight,
  Clock,
  Sparkles,
  MapPin,
  CheckCircle,
  FileText,
  Phone,
  MessageSquare,
  Navigation,
  Minus,
  Plus,
  Eye
} from 'lucide-react';

interface UploadPreFlightViewProps {
  shop: Shop;
  preferences: PrintPreferences;
  onUpdatePreferences: (prefs: PrintPreferences) => void;
  onProceedToDelivery: (doc: UploadedDoc, prefs: PrintPreferences) => void;
  onOpenPreview?: (doc: UploadedDoc) => void;
  onCancelOrderFlow: () => void;
  onBack: () => void;
}

export const UploadPreFlightView: React.FC<UploadPreFlightViewProps> = ({
  shop,
  preferences,
  onUpdatePreferences,
  onProceedToDelivery,
  onOpenPreview,
  onCancelOrderFlow,
}) => {
  const [doc, setDoc] = useState<UploadedDoc>({
    id: 'doc-uploaded',
    name: 'Machine_Learning_Project_Report_v2.pdf',
    size: '2.4 MB',
    fileType: 'application/pdf',
    pageCount: 14,
    rotation: 0,
    croppedBorders: false,
    excludedPages: [],
  });

  const [isScanning, setIsScanning] = useState(false);
  const [report, setReport] = useState<PreFlightReport | null>(null);
  const [queuePausedForEdit, setQueuePausedForEdit] = useState(false);
  const [editSuccessMsg, setEditSuccessMsg] = useState<string | null>(null);

  const performScan = async (targetDoc: UploadedDoc, simulateFlag?: string) => {
    setIsScanning(true);
    setEditSuccessMsg(null);
    try {
      const result = await runPreflightScan(targetDoc.name, targetDoc.pageCount, simulateFlag);
      setReport(result);
      if (!result.passed && result.issues.length > 0) {
        setQueuePausedForEdit(true);
      } else {
        setQueuePausedForEdit(false);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsScanning(false);
    }
  };

  React.useEffect(() => {
    performScan(doc);
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const newDoc: UploadedDoc = {
      id: `doc-${Date.now()}`,
      name: file.name,
      size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
      fileType: file.type || 'application/pdf',
      pageCount: file.name.includes('Report') ? 14 : file.name.includes('Resume') ? 2 : 8,
      rotation: 0,
      croppedBorders: false,
      excludedPages: [],
    };
    setDoc(newDoc);
    performScan(newDoc);
  };

  const handleSelectSample = (sample: typeof SAMPLE_DOCUMENTS[0]) => {
    const newDoc: UploadedDoc = {
      id: `sample-${Date.now()}`,
      name: sample.name,
      size: sample.size,
      fileType: sample.fileType,
      pageCount: sample.pageCount,
      rotation: 0,
      croppedBorders: false,
      excludedPages: [],
    };
    setDoc(newDoc);
    performScan(
      newDoc,
      sample.hasMarginIssue ? 'margin_error' : sample.hasTypoIssue ? 'typo_warning' : undefined
    );
  };

  const handleRotate = () => {
    const nextRot = (doc.rotation + 90) % 360;
    setDoc({ ...doc, rotation: nextRot });
    setEditSuccessMsg(`Rotated orientation to ${nextRot}°`);
    setTimeout(() => setEditSuccessMsg(null), 3000);
  };

  const handleAutoCropMargins = () => {
    setDoc({ ...doc, croppedBorders: true });
    if (report) {
      setReport({
        ...report,
        passed: true,
        issues: report.issues.filter((i) => i.type !== 'margin'),
      });
    }
    setQueuePausedForEdit(false);
    setEditSuccessMsg('Auto-fit 15mm printable gutter margins applied successfully.');
    setTimeout(() => setEditSuccessMsg(null), 4000);
  };

  const handleDeletePage = () => {
    if (doc.pageCount > 1) {
      const newCount = doc.pageCount - 1;
      setDoc({ ...doc, pageCount: newCount });
      setEditSuccessMsg(`Page deleted. Updated to ${newCount} pages.`);
      setTimeout(() => setEditSuccessMsg(null), 3000);
    }
  };

  const singleCopyDigitalPrice =
    preferences.printType === 'color' || preferences.printType === 'photo'
      ? shop.pricePerPageColor
      : shop.pricePerPageBw;
  const bulkPhotocopyRate = shop.bulkPhotocopyPrice;
  const basePerPage = singleCopyDigitalPrice;

  const maxBulkPages = 10;
  const bulkPagesPerCopy = Math.min(doc.pageCount, maxBulkPages);
  const excessPagesPerCopy = Math.max(0, doc.pageCount - maxBulkPages);

  let totalCost = basePerPage * doc.pageCount * preferences.copies;
  let bulkDiscount = 0;

  if (preferences.isBulkMode && preferences.copies > 1) {
    const firstCopyCost = basePerPage * doc.pageCount;
    const additionalCopiesCost =
      (bulkPhotocopyRate * bulkPagesPerCopy + basePerPage * excessPagesPerCopy) *
      (preferences.copies - 1);
    const bulkCost = firstCopyCost + additionalCopiesCost;
    bulkDiscount = Math.max(0, totalCost - bulkCost);
    totalCost = bulkCost;
  }

  if (preferences.binding === 'spiral') totalCost += 25 * preferences.copies;
  if (preferences.binding === 'staple') totalCost += 2 * preferences.copies;

  return (
    <div className="space-y-6 w-full">
      {/* Step Header Banner */}
      <div className="bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-teal-600 dark:text-teal-400">
              Step 2 of 4 · Document Upload & Pre-Flight
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Printing at {shop.name}
            </h1>
            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>{shop.address}</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-slate-700 dark:text-slate-200">{shop.distance}</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-teal-700 dark:text-teal-400">
                {preferences.printType.toUpperCase()} ({preferences.format})
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 flex-wrap text-xs font-medium">
            {shop.phone && (
              <a
                href={`tel:${shop.phone}`}
                className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-400 transition-colors"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>{shop.phone}</span>
              </a>
            )}
            {shop.whatsapp && (
              <a
                href={`https://wa.me/${shop.whatsapp}?text=Hi%20${encodeURIComponent(shop.name)},%20I%20am%20preparing%20a%20print%20order%20on%20PaperPal.`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>
            )}
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${shop.name} ${shop.address}`)}&travelmode=walking`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-teal-700 dark:text-teal-400 hover:underline"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>Map ({shop.walkTime})</span>
            </a>
            <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-semibold tabular-nums">
              <Clock className="w-3.5 h-3.5" />
              Queue #2
            </span>
          </div>
        </div>
      </div>

      {/* Main 12-Col Full-Width Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left 7 Columns: Upload + Pre-Flight Engine */}
        <div className="xl:col-span-7 space-y-6">
          <div className="bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Upload Document
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Accepts PDF, DOCX, PNG, or JPG. Files are normalized automatically for printer hardware.
              </p>
            </div>

            <div className="relative border border-dashed border-slate-300 dark:border-slate-700 hover:border-teal-500 dark:hover:border-teal-500 rounded-md p-8 text-center bg-slate-50/60 dark:bg-slate-900/40 transition-colors group">
              <input
                type="file"
                accept=".pdf,.docx,.doc,.png,.jpg,.jpeg"
                onChange={handleFileUpload}
                aria-label="Upload document file"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <div className="w-11 h-11 rounded-md bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 flex items-center justify-center mx-auto mb-3 group-hover:scale-105 transition-transform">
                <UploadCloud className="w-5 h-5 text-teal-600 dark:text-teal-400" />
              </div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                Drag and drop your file, or click to browse
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                Current: <span className="font-medium text-slate-800 dark:text-slate-200">{doc.name}</span> · {doc.size} · {doc.pageCount} pages
              </div>
            </div>

            {/* Sample Documents */}
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                <span>Quick test documents</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_DOCUMENTS.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => handleSelectSample(sample)}
                    className={`px-3 py-2 rounded-lg border text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer ${
                      doc.name === sample.name
                        ? 'bg-slate-900 dark:bg-teal-500 text-white dark:text-slate-950 border-slate-900 dark:border-teal-500 font-semibold'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate max-w-[180px]">{sample.name}</span>
                    {sample.hasTypoIssue && (
                      <span className="text-[11px] opacity-80">· Typo alert</span>
                    )}
                    {sample.hasMarginIssue && (
                      <span className="text-[11px] opacity-80">· Margin error</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* AI Pre-Flight Status */}
          <div className="bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-slate-900 dark:bg-teal-500/20 text-teal-400 border border-slate-800 dark:border-teal-700/60 flex items-center justify-center text-xs font-bold">
                  AI
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-none">
                    Pre-Flight Inspection
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Checks cover typos, margin boundaries, and blank pages
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => performScan(doc)}
                disabled={isScanning}
                className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:text-teal-900 dark:hover:text-teal-300 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
                <span>{isScanning ? 'Scanning...' : 'Re-scan'}</span>
              </button>
            </div>

            {isScanning ? (
              <div className="py-8 text-center">
                <div className="inline-block w-7 h-7 border-2 border-teal-500 border-t-transparent rounded-full animate-spin mb-2" />
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Running optical layout and margin check...
                </p>
              </div>
            ) : report ? (
              <div className="space-y-3">
                {report.passed ? (
                  <div className="p-4 rounded-md bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/70 flex items-start gap-3">
                    <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div className="text-xs text-emerald-900 dark:text-emerald-200 leading-relaxed">
                      <span className="font-semibold text-sm block mb-0.5">
                        Pre-Flight Passed — Ready for High-Speed Print
                      </span>
                      Cover title: "{report.detectedCoverTitle}" · DPI: {report.resolutionDpi} (Optimal) · Margins normalized.
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {report.issues.map((issue, idx) => (
                      <div
                        key={idx}
                        className={`p-4 rounded-md border flex items-start gap-3 ${
                          issue.severity === 'error'
                            ? 'bg-rose-50 dark:bg-rose-950/35 border-rose-200 dark:border-rose-800/70 text-rose-900 dark:text-rose-100'
                            : 'bg-amber-50 dark:bg-amber-950/35 border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-100'
                        }`}
                      >
                        <AlertTriangle
                          className={`w-5 h-5 shrink-0 mt-0.5 ${
                            issue.severity === 'error' ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'
                          }`}
                        />
                        <div className="flex-1 text-xs space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-sm">
                              {issue.title} {issue.pageNumber ? `(Page ${issue.pageNumber})` : ''}
                            </span>
                            <span className="text-[11px] font-semibold uppercase tracking-wide opacity-80">
                              {issue.severity}
                            </span>
                          </div>
                          <p className="opacity-90 leading-relaxed">{issue.description}</p>
                          <p className="pt-1 font-medium text-teal-800 dark:text-teal-300">
                            Suggested fix: {issue.suggestedFix}
                          </p>
                        </div>
                      </div>
                    ))}

                    {queuePausedForEdit && (
                      <div className="p-3.5 rounded-md bg-teal-50/80 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 flex items-center justify-between flex-wrap gap-3">
                        <span className="text-xs font-semibold text-teal-900 dark:text-teal-100">
                          Free Edit Hold Active — Queue position #2 is frozen
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={handleAutoCropMargins}
                            className="px-3 py-1.5 bg-slate-900 dark:bg-teal-500 text-white dark:text-slate-950 text-xs font-semibold rounded-lg hover:bg-slate-800 cursor-pointer transition-colors"
                          >
                            Auto-Fix Margins Now
                          </button>
                          <button
                            type="button"
                            onClick={() => setQueuePausedForEdit(false)}
                            className="px-3 py-1.5 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            Print As-Is
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : null}

            {/* In-App Fix Toolbar */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={handleRotate}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Rotate 90° ({doc.rotation}°)</span>
                </button>

                <button
                  type="button"
                  onClick={handleAutoCropMargins}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Crop className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  <span>Auto-Fit Margins {doc.croppedBorders ? '✓' : ''}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDeletePage}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Extra Page</span>
                </button>

                {onOpenPreview && (
                  <button
                    type="button"
                    onClick={() => onOpenPreview(doc)}
                    className="px-3 py-1.5 rounded-lg border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-300 text-xs font-semibold hover:bg-teal-100 dark:hover:bg-teal-900/60 flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Page Preview</span>
                  </button>
                )}
              </div>

              <label className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline cursor-pointer">
                Replace file
                <input
                  type="file"
                  accept=".pdf,.docx,.doc"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            {editSuccessMsg && (
              <div className="text-xs font-medium text-teal-800 dark:text-teal-200 bg-teal-50 dark:bg-teal-950/40 px-3.5 py-2 rounded-lg border border-teal-200 dark:border-teal-800">
                {editSuccessMsg}
              </div>
            )}
          </div>
        </div>

        {/* Right 5 Columns: Configuration, Bulk, Privacy & Summary */}
        <div className="xl:col-span-5 space-y-6">
          {/* Copies */}
          <div className="bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Layers className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    Number of Copies
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {doc.pageCount} pgs × {preferences.copies} = {doc.pageCount * preferences.copies} printed sides
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-lg border border-slate-200/80 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => onUpdatePreferences({ ...preferences, copies: Math.max(1, preferences.copies - 1) })}
                  disabled={preferences.copies <= 1}
                  className="w-8 h-8 rounded-md bg-white dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  title="Decrease copies"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  type="number"
                  min="1"
                  max="999"
                  value={preferences.copies}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    onUpdatePreferences({ ...preferences, copies: isNaN(val) ? 1 : Math.max(1, Math.min(999, val)) });
                  }}
                  className="w-12 text-center text-sm font-bold text-slate-900 dark:text-white focus:outline-hidden bg-transparent tabular-nums"
                  title="Exact copies count"
                />
                <button
                  type="button"
                  onClick={() => onUpdatePreferences({ ...preferences, copies: preferences.copies + 1 })}
                  className="w-8 h-8 rounded-md bg-white dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center hover:bg-slate-50 cursor-pointer"
                  title="Increase copies"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Bulk Mode Toggle */}
          <div
            onClick={() =>
              onUpdatePreferences({
                ...preferences,
                isBulkMode: !preferences.isBulkMode,
              })
            }
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onUpdatePreferences({ ...preferences, isBulkMode: !preferences.isBulkMode });
              }
            }}
            className={`p-5 rounded-lg border transition-colors cursor-pointer space-y-2 ${
              preferences.isBulkMode
                ? 'bg-teal-50/70 dark:bg-teal-950/35 border-teal-500 dark:border-teal-500'
                : 'bg-white dark:bg-[#101920] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                  "Print 1, Xerox 5" Bulk Mode
                </h4>
                <span className="text-xs font-medium text-teal-700 dark:text-teal-400">
                  Digital 1st copy + high-speed photocopy
                </span>
              </div>
              <input
                type="checkbox"
                checked={preferences.isBulkMode}
                onChange={() => {}}
                className="w-4 h-4 mt-1 accent-teal-600 cursor-pointer"
              />
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed tabular-nums">
              1st copy printed digitally (₹{basePerPage.toFixed(1)}/pg). Subsidized photocopy rate (₹{bulkPhotocopyRate.toFixed(2)}/pg) applies up to 10 pages per copy.
            </p>

            {preferences.isBulkMode && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="pt-3 mt-2 border-t border-teal-200 dark:border-teal-800/70 space-y-2.5 text-xs"
              >
                <p className="text-amber-800 dark:text-amber-300 font-medium">
                  {doc.pageCount > 10
                    ? `First 10 pages/copy at ₹${bulkPhotocopyRate.toFixed(2)}/pg; remaining ${doc.pageCount - 10} pages at standard rate.`
                    : `All ${doc.pageCount} pages qualify for the subsidized bulk cap.`}
                </p>
                {preferences.copies > 1 && (
                  <div className="flex items-center justify-between font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    <span>Estimated bulk savings</span>
                    <span>Save ₹{bulkDiscount.toFixed(2)}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sensitive Privacy Envelope */}
          <div
            onClick={() =>
              onUpdatePreferences({
                ...preferences,
                isSensitive: !preferences.isSensitive,
              })
            }
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onUpdatePreferences({ ...preferences, isSensitive: !preferences.isSensitive });
              }
            }}
            className={`p-5 rounded-lg border transition-colors cursor-pointer space-y-2 ${
              preferences.isSensitive
                ? 'bg-slate-900 dark:bg-slate-900 text-white border-slate-800 dark:border-teal-500/80'
                : 'bg-white dark:bg-[#101920] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Shield className={`w-4 h-4 shrink-0 ${preferences.isSensitive ? 'text-teal-400' : 'text-slate-600 dark:text-slate-400'}`} />
                <div>
                  <h4 className={`text-sm font-semibold ${preferences.isSensitive ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                    Sensitive Document Privacy
                  </h4>
                  <span className={`text-xs font-medium ${preferences.isSensitive ? 'text-teal-400' : 'text-slate-500 dark:text-slate-400'}`}>
                    Blind QR + tamper envelope + OTP
                  </span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={preferences.isSensitive}
                onChange={() => {}}
                className="w-4 h-4 mt-1 accent-teal-500 cursor-pointer"
              />
            </div>

            <p className={`text-xs leading-relaxed ${preferences.isSensitive ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'}`}>
              For resumes, ID cards, and grade sheets. Operator cannot inspect pages — sealed in a tamper-evident envelope with dynamic OTP release.
            </p>
          </div>

          {/* Pricing Breakdown & CTA */}
          <div className="p-5 rounded-lg bg-white dark:bg-[#101920] border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Estimated total</div>
                <div className="text-3xl font-bold text-slate-900 dark:text-white flex items-baseline gap-2 tabular-nums">
                  <span>₹{totalCost.toFixed(2)}</span>
                  {bulkDiscount > 0 && (
                    <span className="text-sm font-normal text-slate-400 line-through">
                      ₹{(totalCost + bulkDiscount).toFixed(2)}
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  {doc.pageCount} pgs × {preferences.copies} {preferences.copies === 1 ? 'copy' : 'copies'}
                  {preferences.binding !== 'none' ? ` + ${preferences.binding} binding` : ''}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/80">
              <button
                type="button"
                onClick={onCancelOrderFlow}
                className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer whitespace-nowrap"
              >
                Cancel Order
              </button>

              <button
                type="button"
                onClick={() => onProceedToDelivery(doc, preferences)}
                className="flex-1 py-2.5 px-5 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 font-semibold text-sm btn-press flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <span>Proceed to Delivery</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
