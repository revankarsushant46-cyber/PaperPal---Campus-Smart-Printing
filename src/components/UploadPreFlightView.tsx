import React, { useState } from 'react';
import { Shop, PrintPreferences, UploadedDoc, PreFlightReport, PreFlightIssue } from '../types';
import { runPreflightScan } from '../services/preflightService';
import { SAMPLE_DOCUMENTS } from '../data/mockShops';
import {
  UploadCloud,
  FileCheck,
  AlertTriangle,
  RotateCw,
  Crop,
  Trash2,
  RefreshCw,
  Shield,
  Layers,
  ArrowRight,
  Info,
  Clock,
  Sparkles,
  MapPin,
  CheckCircle,
  XCircle,
  HelpCircle,
  FileText,
  Phone,
  MessageSquare,
  Navigation,
  Minus,
  Plus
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
  onBack,
}) => {
  // Uploaded document state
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

  // Trigger scanning when file changes or manually
  const performScan = async (targetDoc: UploadedDoc, simulateFlag?: string) => {
    setIsScanning(true);
    setEditSuccessMsg(null);
    try {
      const result = await runPreflightScan(targetDoc.name, targetDoc.pageCount, simulateFlag);
      setReport(result);
      if (!result.passed && result.issues.length > 0) {
        setQueuePausedForEdit(true); // Automatically hold queue spot for student
      } else {
        setQueuePausedForEdit(false);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsScanning(false);
    }
  };

  // Run initial scan on mount
  React.useEffect(() => {
    performScan(doc);
  }, []);

  // Handle custom file upload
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

  // Select sample document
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

  // In-app editing tools
  const handleRotate = () => {
    const nextRot = (doc.rotation + 90) % 360;
    setDoc({ ...doc, rotation: nextRot });
    setEditSuccessMsg(`Rotated orientation to ${nextRot}°`);
    setTimeout(() => setEditSuccessMsg(null), 3000);
  };

  const handleAutoCropMargins = () => {
    setDoc({ ...doc, croppedBorders: true });
    // Clear margin error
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
      // If typo was on cover and page deleted or changed
      setEditSuccessMsg(`Page deleted. Updated to ${newCount} pages.`);
      setTimeout(() => setEditSuccessMsg(null), 3000);
    }
  };

  // Pricing calculations
  const singleCopyDigitalPrice =
    preferences.printType === 'color' || preferences.printType === 'photo'
      ? shop.pricePerPageColor
      : shop.pricePerPageBw;
  const bulkPhotocopyRate = shop.bulkPhotocopyPrice; // cheaper photocopy rate

  const basePerPage = singleCopyDigitalPrice;
  const totalPages = doc.pageCount * preferences.copies;

  // Bulk Mode calculation: 1st copy at digital rate, remaining (copies-1) at photocopy rate!
  // Constraint: for bulk xerox, the value of one copy should not exceed more than 10 pages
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

  // Binding fee
  if (preferences.binding === 'spiral') totalCost += 25 * preferences.copies;
  if (preferences.binding === 'staple') totalCost += 2 * preferences.copies;

  return (
    <div className="space-y-4">
      {/* Step Banner */}
      <div className="bg-white dark:bg-[#0c181b] rounded-3xl border-2 border-black dark:border-cyan-800/80 p-4 sm:p-5 shadow-sm text-black dark:text-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-extrabold text-teal-800 dark:text-[#48e0d8] uppercase tracking-wider">
              Step 2 of 4 · Document Upload & Pre-Flight
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-black dark:text-white font-baloo">
              Printing at: {shop.name}
            </h1>
            <p className="text-xs text-slate-600 dark:text-cyan-200/90 flex items-center gap-1 mt-0.5">
              <MapPin className="w-3.5 h-3.5 text-slate-400 dark:text-cyan-400" />
              <span>{shop.address}</span>
              <span>·</span>
              <span className="font-semibold text-black dark:text-white">{shop.distance}</span>
              <span>·</span>
              <span className="font-semibold text-teal-800 dark:text-[#48e0d8]">
                {preferences.printType.toUpperCase()} ({preferences.format})
              </span>
            </p>
            {/* Contact options & Google Maps redirect for shop */}
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              {shop.phone && (
                <a
                  href={`tel:${shop.phone}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-[#091a1d] hover:bg-slate-200 dark:hover:bg-[#122e35] text-slate-800 dark:text-cyan-100 border border-black/20 dark:border-cyan-700 transition-colors"
                  title="Call shopkeeper"
                >
                  <Phone className="w-3 h-3 text-teal-600 dark:text-[#48e0d8]" />
                  <span>Call {shop.phone}</span>
                </a>
              )}
              {shop.whatsapp && (
                <a
                  href={`https://wa.me/${shop.whatsapp}?text=Hi%20${encodeURIComponent(shop.name)},%20I%20am%20preparing%20a%20print%20order%20on%20PaperPal.`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/80 hover:bg-emerald-100 dark:hover:bg-emerald-900 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 transition-colors"
                  title="WhatsApp shopkeeper"
                >
                  <MessageSquare className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                  <span>WhatsApp</span>
                </a>
              )}
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${shop.name} ${shop.address}`)}&travelmode=walking`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#f0f9f8] dark:bg-[#0e272d] hover:bg-teal-100 dark:hover:bg-[#153a42] text-teal-900 dark:text-[#48e0d8] border border-teal-400 dark:border-cyan-700 transition-colors"
                title="Directions on Google Maps"
              >
                <Navigation className="w-3 h-3 text-teal-600 dark:text-[#48e0d8]" />
                <span>Map Route ({shop.walkTime})</span>
              </a>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1 bg-emerald-100 dark:bg-emerald-950/90 text-emerald-800 dark:text-emerald-300 text-xs font-bold rounded-full border border-emerald-300 dark:border-emerald-800 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              <span>Queue position: #2</span>
            </span>
          </div>
        </div>
      </div>

      {/* Main Upload & AI Pre-flight Box */}
      <div className="bg-white dark:bg-[#0c181b] rounded-3xl border-2 border-black dark:border-cyan-800/80 p-5 sm:p-7 shadow-sm space-y-5 text-black dark:text-white">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold font-baloo text-black dark:text-white mb-1">
            Upload Document (Auto-Normalizing Engine)
          </h2>
          <p className="text-xs text-slate-600 dark:text-cyan-200/90">
            Accepts PDF, DOCX, PNG, or JPG. Files are automatically normalized for campus printer hardware (auto-rotate, bleed borders, raster DPI check).
          </p>
        </div>

        {/* Dropzone */}
        <div className="relative border-2 border-dashed border-black/40 dark:border-cyan-700 hover:border-black dark:hover:border-[#48e0d8] rounded-2xl p-6 sm:p-8 text-center bg-[#fafdfc] dark:bg-[#071619] transition-colors group">
          <input
            type="file"
            accept=".pdf,.docx,.doc,.png,.jpg,.jpeg"
            onChange={handleFileUpload}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
          <div className="w-12 h-12 rounded-full bg-[#48e0d8] border-2 border-black flex items-center justify-center mx-auto mb-3 shadow-xs group-hover:scale-110 transition-transform">
            <UploadCloud className="w-6 h-6 text-black" />
          </div>
          <div className="text-sm font-extrabold font-baloo text-black dark:text-white">
            Drag & drop file or click to browse
          </div>
          <div className="text-xs text-slate-500 dark:text-cyan-300/80 mt-1">
            Current document: <span className="font-bold text-black dark:text-white">{doc.name}</span> ({doc.size}, {doc.pageCount} pages)
          </div>
        </div>

        {/* 1-Click Sample Files for easy testing */}
        <div className="bg-slate-50 dark:bg-[#07171a] rounded-2xl border border-black/20 dark:border-cyan-800 p-3.5">
          <div className="text-[11px] font-bold text-slate-700 dark:text-cyan-200 uppercase tracking-wider mb-2 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-[#48e0d8]" />
            <span>Try Quick Test Documents:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {SAMPLE_DOCUMENTS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => handleSelectSample(sample)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  doc.name === sample.name
                    ? 'bg-black dark:bg-[#48e0d8] text-white dark:text-black border-black dark:border-[#48e0d8] shadow-xs font-bold'
                    : 'bg-white dark:bg-[#0c2024] text-slate-800 dark:text-cyan-100 border-black/30 dark:border-cyan-700/80 hover:border-black'
                }`}
              >
                <FileText className="w-3.5 h-3.5 text-teal-500 dark:text-[#48e0d8]" />
                <span className="truncate max-w-[170px]">{sample.name}</span>
                {sample.hasTypoIssue && (
                  <span className="text-[9px] bg-amber-400 text-black px-1.5 py-0.2 rounded-full font-bold">
                    Typo Alert
                  </span>
                )}
                {sample.hasMarginIssue && (
                  <span className="text-[9px] bg-rose-400 text-black px-1.5 py-0.2 rounded-full font-bold">
                    Margin Error
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* AI Pre-Flight Status Card */}
        <div className="border-2 border-black dark:border-cyan-800 rounded-2xl p-4 bg-[#f8faf9] dark:bg-[#07171a]">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-black dark:bg-cyan-950 text-[#48e0d8] border border-cyan-700 flex items-center justify-center font-bold">
                AI
              </div>
              <div>
                <h3 className="text-sm font-extrabold font-baloo text-black dark:text-white leading-none">
                  Gemini Pre-Flight Inspection
                </h3>
                <span className="text-[10px] text-slate-500 dark:text-cyan-300/80">
                  Scanned for cover typos, margin boundaries, and blank pages
                </span>
              </div>
            </div>

            <button
              onClick={() => performScan(doc)}
              disabled={isScanning}
              className="text-xs font-bold text-teal-800 dark:text-[#48e0d8] hover:text-black dark:hover:text-white flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
              <span>{isScanning ? 'Scanning...' : 'Re-scan'}</span>
            </button>
          </div>

          {/* Scanning animation or result */}
          {isScanning ? (
            <div className="py-6 text-center">
              <div className="inline-block w-8 h-8 border-4 border-[#48e0d8] border-t-black dark:border-t-white rounded-full animate-spin mb-2" />
              <p className="text-xs font-bold text-slate-700 dark:text-cyan-100">
                Running optical layout and margin check...
              </p>
            </div>
          ) : report ? (
            <div className="space-y-3 mt-3">
              {report.passed ? (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 flex items-start gap-2.5">
                  <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div className="text-xs text-emerald-950 dark:text-emerald-200">
                    <span className="font-extrabold font-baloo text-sm text-emerald-900 dark:text-white block">
                      Pre-Flight Passed: Ready for High-Speed Print
                    </span>
                    Cover title validated: "{report.detectedCoverTitle}". DPI: {report.resolutionDpi} (Optimal). Auto-normalized margins ready.
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {report.issues.map((issue, idx) => (
                    <div
                      key={idx}
                      className={`p-3.5 rounded-xl border-2 flex items-start gap-3 ${
                        issue.severity === 'error'
                          ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-400 dark:border-rose-700 text-rose-950 dark:text-rose-100'
                          : 'bg-amber-50 dark:bg-amber-950/50 border-amber-400 dark:border-amber-700 text-amber-950 dark:text-amber-100'
                      }`}
                    >
                      <AlertTriangle
                        className={`w-5 h-5 shrink-0 mt-0.5 ${
                          issue.severity === 'error' ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'
                        }`}
                      />
                      <div className="flex-1 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold font-baloo text-sm">
                            {issue.title} {issue.pageNumber ? `(Page ${issue.pageNumber})` : ''}
                          </span>
                          <span
                            className={`text-[9px] uppercase font-black px-2 py-0.5 rounded-full ${
                              issue.severity === 'error'
                                ? 'bg-rose-200 dark:bg-rose-900 text-rose-900 dark:text-rose-100'
                                : 'bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-100'
                            }`}
                          >
                            {issue.severity}
                          </span>
                        </div>
                        <p className="mt-1 text-slate-700 dark:text-slate-200">{issue.description}</p>
                        <p className="mt-1.5 font-bold text-teal-900 dark:text-[#48e0d8] bg-white/70 dark:bg-black/40 p-1.5 rounded-lg border border-black/10 dark:border-cyan-800">
                          Fix suggestion: {issue.suggestedFix}
                        </p>
                      </div>
                    </div>
                  ))}

                  {/* Free Edit Queue Hold Banner */}
                  {queuePausedForEdit && (
                    <div className="p-3 rounded-xl bg-teal-50 dark:bg-[#0d2a30] border-2 border-teal-500 dark:border-cyan-500 flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full bg-teal-500 animate-ping" />
                        <span className="text-xs font-extrabold text-teal-950 dark:text-cyan-100">
                          "Free Edit" Queue Hold Active: Your position #2 is frozen.
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleAutoCropMargins}
                          className="px-3 py-1 bg-black text-white text-xs font-bold rounded-full hover:bg-slate-800 cursor-pointer"
                        >
                          Auto-Fix Margins Now
                        </button>
                        <button
                          type="button"
                          onClick={() => setQueuePausedForEdit(false)}
                          className="px-3 py-1 bg-white dark:bg-[#07171a] text-slate-700 dark:text-cyan-200 text-xs font-bold rounded-full border border-black/20 dark:border-cyan-800 hover:text-black dark:hover:text-white cursor-pointer"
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

          {/* In-app Editing Toolbar */}
          <div className="mt-4 pt-3 border-t border-black/10 dark:border-cyan-900/60 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-bold text-slate-700 dark:text-cyan-200 uppercase">
                In-App Fixes:
              </span>
              <button
                type="button"
                onClick={handleRotate}
                className="px-2.5 py-1 rounded-lg border border-black dark:border-cyan-700 bg-white dark:bg-[#0c1f24] text-xs font-semibold text-black dark:text-cyan-100 hover:bg-slate-100 dark:hover:bg-[#122e35] flex items-center gap-1 cursor-pointer transition-colors"
                title="Rotate 90 degrees"
              >
                <RotateCw className="w-3 h-3" />
                <span>Rotate 90° ({doc.rotation}°)</span>
              </button>

              <button
                type="button"
                onClick={handleAutoCropMargins}
                className="px-2.5 py-1 rounded-lg border border-black dark:border-cyan-700 bg-white dark:bg-[#0c1f24] text-xs font-semibold text-black dark:text-cyan-100 hover:bg-slate-100 dark:hover:bg-[#122e35] flex items-center gap-1 cursor-pointer transition-colors"
                title="Fit to safe printable margins"
              >
                <Crop className="w-3 h-3 text-teal-600 dark:text-[#48e0d8]" />
                <span>Auto-Fit Margins {doc.croppedBorders ? '✓' : ''}</span>
              </button>

              <button
                type="button"
                onClick={handleDeletePage}
                className="px-2.5 py-1 rounded-lg border border-black dark:border-cyan-700 bg-white dark:bg-[#0c1f24] text-xs font-semibold text-rose-700 dark:text-rose-400 hover:bg-slate-100 dark:hover:bg-[#122e35] flex items-center gap-1 cursor-pointer transition-colors"
                title="Delete unwanted page"
              >
                <Trash2 className="w-3 h-3 text-rose-600 dark:text-rose-400" />
                <span>Delete Blank/Extra Page</span>
              </button>

              {onOpenPreview && (
                <button
                  type="button"
                  onClick={() => onOpenPreview(doc)}
                  className="px-2.5 py-1 rounded-lg border-2 border-black dark:border-cyan-400 bg-[#48e0d8] text-black text-xs font-bold hover:bg-[#3cd0c8] flex items-center gap-1 cursor-pointer shadow-xs"
                  title="Inspect visual page-by-page layout"
                >
                  <span>👁 Page-by-Page Preview</span>
                </button>
              )}
            </div>

            <label className="text-xs font-bold text-teal-800 dark:text-[#48e0d8] hover:text-black dark:hover:text-white underline cursor-pointer">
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
            <div className="mt-2 text-xs font-bold text-teal-900 dark:text-cyan-100 bg-[#48e0d8]/30 dark:bg-[#48e0d8]/20 px-3 py-1.5 rounded-lg border border-teal-500 dark:border-cyan-600 animate-in fade-in">
              ✓ {editSuccessMsg}
            </div>
          )}
        </div>

        {/* Copies Direct Adjustment & Quick Toggles */}
        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#08181c] border-2 border-black dark:border-cyan-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-teal-700 dark:text-[#48e0d8]" />
            <div>
              <div className="text-xs font-extrabold text-black dark:text-white font-baloo">
                Number of Copies to Print
              </div>
              <div className="text-[11px] text-slate-500 dark:text-cyan-200/80">
                Type directly or use buttons: {doc.pageCount} pgs × {preferences.copies} {preferences.copies === 1 ? 'copy' : 'copies'} = {doc.pageCount * preferences.copies} total printed sides
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-slate-50 dark:bg-[#0c2024] p-1 rounded-xl border border-black/30 dark:border-cyan-700 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => onUpdatePreferences({ ...preferences, copies: Math.max(1, preferences.copies - 1) })}
              disabled={preferences.copies <= 1}
              className="w-8 h-8 rounded-lg bg-white dark:bg-[#071316] border border-black/20 dark:border-cyan-700 text-black dark:text-white flex items-center justify-center font-bold hover:bg-slate-100 dark:hover:bg-[#122e35] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
              title="Decrease copies"
            >
              <Minus className="w-4 h-4" />
            </button>
            <div className="flex items-center justify-center gap-1">
              <input
                type="number"
                min="1"
                max="999"
                value={preferences.copies}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  onUpdatePreferences({ ...preferences, copies: isNaN(val) ? 1 : Math.max(1, Math.min(999, val)) });
                }}
                className="w-16 text-center text-base font-extrabold font-baloo text-black dark:text-white focus:outline-hidden bg-white dark:bg-[#071316] rounded-lg py-1 border-2 border-black dark:border-cyan-600"
                title="Type exact copies count"
              />
              <span className="text-xs font-bold text-slate-600 dark:text-cyan-200 pr-1">
                {preferences.copies === 1 ? 'copy' : 'copies'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onUpdatePreferences({ ...preferences, copies: preferences.copies + 1 })}
              className="w-8 h-8 rounded-lg bg-white dark:bg-[#071316] border border-black/20 dark:border-cyan-700 text-black dark:text-white flex items-center justify-center font-bold hover:bg-slate-100 dark:hover:bg-[#122e35] cursor-pointer transition-colors"
              title="Increase copies"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Bulk Mode & Sensitive Document Toggles */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          {/* "Print 1, Xerox 5" Bulk Mode Toggle */}
          <div
            onClick={() =>
              onUpdatePreferences({
                ...preferences,
                isBulkMode: !preferences.isBulkMode,
              })
            }
            className={`p-4 rounded-2xl border-2 transition-all cursor-pointer ${
              preferences.isBulkMode
                ? 'bg-[#f0f9f8] dark:bg-[#092226] border-teal-600 dark:border-cyan-400 shadow-sm'
                : 'bg-white dark:bg-[#08181c] border-black dark:border-cyan-800 hover:bg-slate-50 dark:hover:bg-[#0c2227]'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#48e0d8] border-2 border-black flex items-center justify-center font-black text-xs text-black">
                  ₹
                </div>
                <div>
                  <h4 className="text-sm font-extrabold font-baloo text-black dark:text-white">
                    "Print 1, Xerox 5" Bulk Mode
                  </h4>
                  <span className="text-[11px] font-bold text-teal-800 dark:text-[#48e0d8]">
                    Digital 1st Copy + High-Speed Photocopy
                  </span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={preferences.isBulkMode}
                onChange={() => {}} // handled by parent div
                className="w-5 h-5 accent-[#48e0d8] cursor-pointer"
              />
            </div>

            <p className="text-xs text-slate-600 dark:text-cyan-200 mt-2">
              1st master copy printed in digital quality (₹{basePerPage.toFixed(1)}/pg). Subsidized photocopy rate (₹{bulkPhotocopyRate.toFixed(2)}/pg) applies up to 10 pages per copy.
            </p>

            {/* Extended section when bulk mode is enabled */}
            {preferences.isBulkMode && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="mt-3 pt-3 border-t border-teal-300 dark:border-cyan-800 space-y-2.5"
              >
                {/* Ask how many copies */}
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-black dark:text-white font-baloo">
                    How many copies?
                  </span>
                  <div className="flex items-center gap-1.5 bg-white dark:bg-[#071316] rounded-xl border border-black/30 dark:border-cyan-700 px-2 py-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (preferences.copies > 2) {
                          onUpdatePreferences({ ...preferences, copies: preferences.copies - 1 });
                        }
                      }}
                      disabled={preferences.copies <= 2}
                      className="w-6 h-6 rounded flex items-center justify-center font-bold text-xs hover:bg-slate-100 dark:hover:bg-cyan-950 disabled:opacity-30"
                    >
                      -
                    </button>
                    <span className="w-8 text-center text-xs font-black font-baloo text-black dark:text-white">
                      {preferences.copies}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePreferences({ ...preferences, copies: preferences.copies + 1 })
                      }
                      className="w-6 h-6 rounded flex items-center justify-center font-bold text-xs hover:bg-slate-100 dark:hover:bg-cyan-950"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Policy: Capped to max 10 pages for each copy */}
                <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/80 text-[11px] text-amber-950 dark:text-amber-200">
                  <span className="font-extrabold block">
                    Campus Policy: Capped at Max 10 Pages per Copy
                  </span>
                  <span>
                    {doc.pageCount > 10
                      ? `First 10 pages per copy receive the subsidized ₹${bulkPhotocopyRate.toFixed(2)}/pg rate. Excess ${doc.pageCount - 10} pages billed at standard rate.`
                      : `All ${doc.pageCount} pages qualify within the max 10 pages subsidized bulk cap!`}
                  </span>
                </div>

                {preferences.copies > 1 && (
                  <div className="p-2 bg-emerald-100 dark:bg-emerald-950/80 rounded-xl border border-emerald-300 dark:border-emerald-800 text-xs text-emerald-950 dark:text-emerald-200 font-bold flex items-center justify-between">
                    <span>Bulk Savings:</span>
                    <span className="text-sm font-black text-emerald-800 dark:text-emerald-300 font-baloo">
                      Save ₹{bulkDiscount.toFixed(2)}!
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sensitive Document / Privacy Flow Checkbox */}
          <div
            onClick={() =>
              onUpdatePreferences({
                ...preferences,
                isSensitive: !preferences.isSensitive,
              })
            }
            className={`p-4 rounded-2xl border-2 transition-all cursor-pointer ${
              preferences.isSensitive
                ? 'bg-[#0a0a0a] dark:bg-[#07191d] text-white border-black dark:border-cyan-500 shadow-sm'
                : 'bg-white dark:bg-[#0b1c20] border-black dark:border-cyan-800 hover:bg-slate-50 dark:hover:bg-[#10272c]'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <div
                  className={`w-8 h-8 rounded-xl border-2 flex items-center justify-center ${
                    preferences.isSensitive
                      ? 'bg-[#48e0d8] text-black border-white'
                      : 'bg-slate-100 dark:bg-cyan-950 text-black dark:text-cyan-300 border-black dark:border-cyan-700'
                  }`}
                >
                  <Shield className="w-4 h-4 stroke-[2.5]" />
                </div>
                <div>
                  <h4
                    className={`text-sm font-extrabold font-baloo ${
                      preferences.isSensitive ? 'text-white' : 'text-black dark:text-white'
                    }`}
                  >
                    Sensitive Document Privacy
                  </h4>
                  <span
                    className={`text-[11px] font-bold ${
                      preferences.isSensitive ? 'text-[#48e0d8]' : 'text-slate-500 dark:text-cyan-300/80'
                    }`}
                  >
                    Blind QR + Tamper Envelope + OTP
                  </span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={preferences.isSensitive}
                onChange={() => {}}
                className="w-5 h-5 accent-[#48e0d8] cursor-pointer"
              />
            </div>

            <p
              className={`text-xs mt-2 ${
                preferences.isSensitive ? 'text-slate-300 dark:text-cyan-100' : 'text-slate-600 dark:text-cyan-200/80'
              }`}
            >
              For resumes, ID cards, grade sheets. The shop operator cannot see your pages—it prints with a blind QR cover sheet and is sealed in a tamper-evident envelope with dynamic OTP release.
            </p>
          </div>
        </div>

        {/* Pricing Breakdown Summary */}
        <div className="p-4 rounded-2xl bg-slate-100 dark:bg-[#07191d] border-2 border-black dark:border-cyan-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-black dark:text-white">
          <div>
            <div className="text-xs text-slate-600 dark:text-cyan-300/80">Total Print Order Estimate:</div>
            <div className="text-2xl font-black text-black dark:text-white font-baloo flex items-baseline gap-2">
              <span>₹{totalCost.toFixed(2)}</span>
              {bulkDiscount > 0 && (
                <span className="text-xs text-slate-500 dark:text-cyan-400/60 line-through">
                  ₹{(totalCost + bulkDiscount).toFixed(2)}
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-cyan-200/70">
              {doc.pageCount} pages × {preferences.copies} copies
              {preferences.binding !== 'none' ? ` + ${preferences.binding} binding` : ''}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Free Cancellation Control */}
            <button
              type="button"
              onClick={onCancelOrderFlow}
              className="px-4 py-2.5 rounded-full border-2 border-black dark:border-rose-700 bg-white dark:bg-[#0c1f24] text-xs font-bold text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
              title="Cancel while awaiting print in queue"
            >
              Cancel Order
            </button>

            <button
              type="button"
              onClick={() => onProceedToDelivery(doc, preferences)}
              className="px-6 py-3 rounded-full bg-[#48e0d8] text-black font-extrabold text-sm uppercase tracking-wider border-2 border-black btn-press hover:bg-[#3cd0c8] transition-all flex items-center gap-2 cursor-pointer font-baloo shadow-xs"
            >
              <span>PROCEED TO DELIVERY</span>
              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
