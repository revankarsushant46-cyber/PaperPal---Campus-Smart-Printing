import React, { useState } from 'react';
import { Shop, PrintPreferences, UploadedDoc } from '../types';
import {
  FileText,
  Eye,
  Grid,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  RotateCw,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Layers,
  Sparkles,
  ShieldCheck,
  Check
} from 'lucide-react';

interface PrintPreviewViewProps {
  shop: Shop;
  doc: UploadedDoc;
  preferences: PrintPreferences;
  deliveryMethod: 'pickup' | 'quick_commerce';
  onConfirmAndProceed: () => void;
  onBack: () => void;
}

export const PrintPreviewView: React.FC<PrintPreviewViewProps> = ({
  shop,
  doc,
  preferences,
  deliveryMethod,
  onConfirmAndProceed,
  onBack,
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState<'single' | 'grid'>('single');
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [showMarginGuides, setShowMarginGuides] = useState(true);
  const [isConfirmed, setIsConfirmed] = useState(false);

  const totalPages = doc.pageCount;
  const isColor = preferences.printType === 'color' || preferences.printType === 'photo';
  const isA3 = preferences.format === 'A3';
  const isSpiral = preferences.binding === 'spiral';
  const isStaple = preferences.binding === 'staple';

  const handleNextPage = () => {
    if (currentPage < totalPages) setCurrentPage(currentPage + 1);
  };

  const handlePrevPage = () => {
    if (currentPage > 1) setCurrentPage(currentPage - 1);
  };

  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      {/* Top Header Card */}
      <div className="bg-white dark:bg-[#0c181b] rounded-3xl border-2 border-black dark:border-cyan-800/80 p-4 sm:p-5 shadow-sm text-black dark:text-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-extrabold text-teal-800 dark:text-[#48e0d8] uppercase tracking-wider">
              Pre-Payment Review · Layout & Proofing
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-black dark:text-white font-baloo mt-0.5">
              Print Preview: {doc.name}
            </h1>
            <p className="text-xs text-slate-600 dark:text-cyan-200/90 mt-0.5">
              Inspect visual margins, binding gutters, and page orientation before funds enter escrow.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1 bg-[#48e0d8] text-black text-xs font-black rounded-full border border-black shadow-xs font-baloo">
              {totalPages} Pages Confirmed
            </span>
          </div>
        </div>

        {/* Configuration summary pills */}
        <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-black/10 dark:border-cyan-900/50 text-xs">
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#091a1d] border border-black/20 dark:border-cyan-700 font-bold text-slate-800 dark:text-cyan-100">
            📄 {preferences.format} ({isA3 ? 'Large Format' : 'Standard 210×297mm'})
          </span>
          <span
            className={`px-2.5 py-1 rounded-lg border font-bold ${
              isColor
                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700'
                : 'bg-slate-100 dark:bg-[#091a1d] text-slate-800 dark:text-cyan-100 border-black/20 dark:border-cyan-700'
            }`}
          >
            🎨 {preferences.printType.toUpperCase()} ({isColor ? 'Color Laser' : 'Grayscale Xerox'})
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#091a1d] border border-black/20 dark:border-cyan-700 font-bold text-slate-800 dark:text-cyan-100">
            📑 {preferences.binding === 'none' ? 'No Binding' : `${preferences.binding.toUpperCase()} Binding`}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 font-bold">
            ✓ Auto-Rotated ({doc.rotation}°)
          </span>
        </div>
      </div>

      {/* Preview Canvas & Controls Box */}
      <div className="bg-white dark:bg-[#0c181b] rounded-3xl border-2 border-black dark:border-cyan-800/80 p-4 sm:p-6 shadow-sm text-black dark:text-white">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b-2 border-black/20 dark:border-cyan-800">
          {/* View Mode Toggle: Single vs Grid */}
          <div className="flex items-center bg-slate-100 dark:bg-[#071619] p-1 rounded-xl border border-black/20 dark:border-cyan-700 text-xs font-bold">
            <button
              type="button"
              onClick={() => setViewMode('single')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all cursor-pointer ${
                viewMode === 'single'
                  ? 'bg-black dark:bg-[#48e0d8] text-white dark:text-black shadow-xs font-extrabold'
                  : 'text-slate-600 dark:text-cyan-200 hover:text-black dark:hover:text-white'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Page-by-Page</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-black dark:bg-[#48e0d8] text-white dark:text-black shadow-xs font-extrabold'
                  : 'text-slate-600 dark:text-cyan-200 hover:text-black dark:hover:text-white'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>All Pages Grid ({totalPages})</span>
            </button>
          </div>

          {/* Single Page Stepper controls */}
          {viewMode === 'single' && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrevPage}
                disabled={currentPage === 1}
                className="w-8 h-8 rounded-lg border border-black/30 dark:border-cyan-700 bg-white dark:bg-[#091a1d] flex items-center justify-center hover:bg-slate-100 dark:hover:bg-[#122e35] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                title="Previous Page"
              >
                <ChevronLeft className="w-4 h-4 text-black dark:text-white" />
              </button>
              <span className="text-xs font-bold font-baloo px-2 text-black dark:text-white">
                Page {currentPage} of {totalPages}
              </span>
              <button
                type="button"
                onClick={handleNextPage}
                disabled={currentPage === totalPages}
                className="w-8 h-8 rounded-lg border border-black/30 dark:border-cyan-700 bg-white dark:bg-[#091a1d] flex items-center justify-center hover:bg-slate-100 dark:hover:bg-[#122e35] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                title="Next Page"
              >
                <ChevronRight className="w-4 h-4 text-black dark:text-white" />
              </button>
            </div>
          )}

          {/* Safe Margins Guide Toggle */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowMarginGuides(!showMarginGuides)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                showMarginGuides
                  ? 'bg-[#48e0d8] border-black text-black font-extrabold shadow-2xs'
                  : 'bg-white dark:bg-[#091a1d] border-black/30 dark:border-cyan-700 text-slate-700 dark:text-cyan-200 hover:border-black'
              }`}
            >
              <span>Safe Margin Guides</span>
              <span className="text-[10px] font-black">{showMarginGuides ? 'ON' : 'OFF'}</span>
            </button>

            {/* Zoom Controls */}
            {viewMode === 'single' && (
              <div className="flex items-center bg-slate-100 dark:bg-[#071619] rounded-lg border border-black/20 dark:border-cyan-700 p-0.5">
                <button
                  type="button"
                  onClick={() => setZoomLevel(Math.max(75, zoomLevel - 25))}
                  className="p-1 hover:bg-white dark:hover:bg-[#0e272d] rounded text-slate-700 dark:text-cyan-200 cursor-pointer"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-[10px] font-bold px-1.5 text-black dark:text-white">{zoomLevel}%</span>
                <button
                  type="button"
                  onClick={() => setZoomLevel(Math.min(150, zoomLevel + 25))}
                  className="p-1 hover:bg-white dark:hover:bg-[#0e272d] rounded text-slate-700 dark:text-cyan-200 cursor-pointer"
                  title="Zoom In"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Document Rendering Stage */}
        <div className="bg-[#e4eae8] dark:bg-[#061417] p-4 sm:p-8 rounded-2xl border-2 border-black/40 dark:border-cyan-800 min-h-[460px] flex items-center justify-center overflow-auto">
          {viewMode === 'single' ? (
            /* Single Page Detailed Rendering */
            <div
              className={`relative bg-white border-2 border-black shadow-2xl transition-all duration-150 origin-center ${
                isA3 ? 'w-[360px] sm:w-[480px] h-[500px] sm:h-[660px]' : 'w-[300px] sm:w-[380px] h-[420px] sm:h-[530px]'
              }`}
              style={{
                transform: `scale(${zoomLevel / 100}) rotate(${doc.rotation}deg)`,
                filter: isColor ? 'none' : 'grayscale(100%) contrast(110%)',
              }}
            >
              {/* Simulated Spiral Holes on Left Margin */}
              {isSpiral && (
                <div className="absolute left-1.5 top-4 bottom-4 w-4 flex flex-col justify-between items-center z-20 pointer-events-none">
                  {Array.from({ length: 18 }).map((_, i) => (
                    <div
                      key={i}
                      className="w-2.5 h-2.5 rounded-full bg-[#1b2624] border border-black/40 shadow-inner"
                    />
                  ))}
                </div>
              )}

              {/* Simulated Staple Clip in Top Left */}
              {isStaple && (
                <div className="absolute left-4 top-4 w-6 h-1.5 bg-slate-400 border border-slate-700 rounded-xs shadow-sm transform -rotate-45 z-20 pointer-events-none" />
              )}

              {/* Printable Safe Margin Guidelines (dashed) */}
              {showMarginGuides && (
                <div
                  className={`absolute inset-4 border border-dashed border-emerald-500 pointer-events-none z-10 ${
                    isSpiral ? 'left-8' : ''
                  }`}
                >
                  <span className="absolute top-1 right-1 text-[8px] font-bold text-emerald-700 bg-white/90 px-1 rounded">
                    Safe Printable Area (15mm)
                  </span>
                </div>
              )}

              {/* Realistic Rendered Content Based on Current Page */}
              <div
                className={`w-full h-full p-6 sm:p-8 flex flex-col justify-between text-slate-900 select-none ${
                  isSpiral ? 'pl-10' : ''
                }`}
              >
                {currentPage === 1 ? (
                  /* Page 1: Cover Sheet */
                  <div className="flex flex-col justify-between h-full text-center">
                    <div className="pt-4">
                      <div className="w-12 h-12 mx-auto rounded-full bg-slate-900 text-[#48e0d8] flex items-center justify-center font-bold text-xs mb-3 shadow-xs">
                        IIT
                      </div>
                      <div className="text-[10px] uppercase font-bold tracking-widest text-slate-500">
                        Department of Computer Science & Engineering
                      </div>
                      <h2 className="text-base sm:text-xl font-extrabold font-baloo mt-4 leading-tight text-black">
                        {doc.name.replace(/\.[^/.]+$/, '').replace(/_/g, ' ')}
                      </h2>
                      <div className="w-16 h-1 bg-[#48e0d8] mx-auto mt-2 mb-4" />
                      <p className="text-[10px] text-slate-600 max-w-[220px] mx-auto">
                        A Comprehensive Study on Deep Learning Architectures, Kernel Optimization & Autonomous Systems.
                      </p>
                    </div>

                    <div className="border-t border-slate-200 pt-4 text-[10px] space-y-1">
                      <p className="font-bold text-black">Submitted by: Alex Verma</p>
                      <p className="text-slate-500">Roll No: 2024CSB1042 · Section 3A</p>
                      <p className="text-slate-400">Academic Year 2026–2027</p>
                    </div>

                    <div className="text-[9px] text-slate-400 font-mono">
                      Page 1 of {totalPages}
                    </div>
                  </div>
                ) : currentPage === 2 ? (
                  /* Page 2: Problem Formulation & Equations */
                  <div className="flex flex-col justify-between h-full text-left">
                    <div>
                      <div className="text-[11px] font-extrabold text-black uppercase tracking-wider pb-1 border-b border-black/20">
                        1. Problem Formulation & Objective
                      </div>
                      <p className="text-[9px] text-slate-700 mt-2 leading-relaxed">
                        {'Let D = {(x_i, y_i)} denote the training corpus where x_i in R^d and y_i in {0, 1}. We optimize the objective loss function across mini-batches.'}
                      </p>

                      {/* Equation block that was flagged during pre-flight */}
                      <div className="my-3 p-2 bg-slate-50 rounded border border-slate-300 text-center font-mono text-[9px] text-slate-800">
                        {'L(theta) = -(1/N) * sum [ y_i * log(y_hat_i) + (1 - y_i) * log(1 - y_hat_i) ]'}
                      </div>

                      <div className="text-[9px] text-slate-700 leading-relaxed">
                        The gradient propagation ensures convergence rate O(1 / sqrt(T)) under standard convexity constraints.
                      </div>
                    </div>

                    <div className="text-center text-[9px] text-slate-400 font-mono">
                      Page 2 of {totalPages}
                    </div>
                  </div>
                ) : (
                  /* Page 3+: Charts & Figures */
                  <div className="flex flex-col justify-between h-full text-left">
                    <div>
                      <div className="text-[11px] font-extrabold text-black uppercase tracking-wider pb-1 border-b border-black/20">
                        {currentPage}. System Architecture & Benchmarks
                      </div>

                      {/* Chart preview */}
                      <div className="my-3 p-3 bg-slate-50 rounded border border-slate-300">
                        <div className="text-[9px] font-bold text-slate-700 mb-1">
                          Fig {currentPage}.1: Model Loss & Validation Curves
                        </div>
                        <div className="h-24 w-full bg-white border border-slate-200 rounded flex items-end justify-between px-2 pt-2 gap-1">
                          <div className="w-1/6 bg-teal-500 rounded-t h-4/5" />
                          <div className="w-1/6 bg-teal-400 rounded-t h-3/5" />
                          <div className="w-1/6 bg-teal-600 rounded-t h-2/5" />
                          <div className="w-1/6 bg-[#48e0d8] rounded-t h-1/2" />
                          <div className="w-1/6 bg-slate-800 rounded-t h-1/3" />
                        </div>
                        <div className="text-[8px] text-slate-500 text-center mt-1">
                          Epochs (1 to 50) vs Precision-Recall Curve
                        </div>
                      </div>

                      <p className="text-[9px] text-slate-700 leading-relaxed">
                        Observations verify that auto-normalized batch sizes yield monotonic accuracy gains without memory overflows.
                      </p>
                    </div>

                    <div className="text-center text-[9px] text-slate-400 font-mono">
                      Page {currentPage} of {totalPages}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Multi-page Grid View */
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3 w-full max-h-[440px] overflow-y-auto p-2">
              {Array.from({ length: totalPages }).map((_, index) => {
                const pageNum = index + 1;
                const isSelected = pageNum === currentPage;
                return (
                  <div
                    key={pageNum}
                    onClick={() => {
                      setCurrentPage(pageNum);
                      setViewMode('single');
                    }}
                    className={`relative bg-white rounded-lg border-2 p-2 shadow-xs cursor-pointer hover:border-black transition-all flex flex-col justify-between h-36 ${
                      isSelected ? 'border-black ring-2 ring-[#48e0d8]' : 'border-black/30'
                    }`}
                    style={{
                      filter: isColor ? 'none' : 'grayscale(100%)',
                    }}
                  >
                    <div className="text-[8px] font-bold text-slate-500 pb-0.5 border-b border-slate-200">
                      Pg {pageNum}
                    </div>

                    {/* Miniature Page Skeleton */}
                    <div className="space-y-1 my-auto">
                      <div className="w-3/4 h-1.5 bg-slate-400 rounded" />
                      <div className="w-full h-1 bg-slate-200 rounded" />
                      <div className="w-5/6 h-1 bg-slate-200 rounded" />
                      {pageNum === 1 ? (
                        <div className="w-8 h-8 rounded-full bg-slate-300 mx-auto my-1" />
                      ) : (
                        <div className="w-full h-8 bg-slate-100 border border-slate-200 rounded my-1" />
                      )}
                      <div className="w-2/3 h-1 bg-slate-200 rounded" />
                    </div>

                    <div className="text-[7px] text-center text-slate-400 font-mono">
                      {preferences.format}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Verification Checklist */}
        <div className="mt-5 p-4 rounded-2xl bg-slate-50 dark:bg-[#071619] border-2 border-black/20 dark:border-cyan-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-black dark:text-white">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-black dark:text-white">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Pre-Flight Print Layout Verified</span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-cyan-200/80">
              Total {totalPages} pages · {preferences.format} · {preferences.copies} {preferences.copies === 1 ? 'copy' : 'copies'} · {isColor ? 'Color' : 'B&W'} · {preferences.binding} binding
            </p>
          </div>

          {/* User Confirmation Checkbox */}
          <label className="flex items-center gap-2 cursor-pointer bg-white dark:bg-[#0c1f24] px-3 py-2 rounded-xl border border-black/30 dark:border-cyan-700 hover:border-black dark:hover:border-cyan-400 transition-colors">
            <input
              type="checkbox"
              checked={isConfirmed}
              onChange={(e) => setIsConfirmed(e.target.checked)}
              className="w-4 h-4 accent-[#48e0d8] cursor-pointer"
            />
            <span className="text-xs font-bold text-black dark:text-white select-none">
              I confirm the page layout & page count ({totalPages} pgs)
            </span>
          </label>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="p-4 rounded-3xl bg-white dark:bg-[#0c181b] border-2 border-black dark:border-cyan-800/80 flex items-center justify-between shadow-sm">
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 text-xs font-bold text-slate-700 dark:text-cyan-200 hover:text-black dark:hover:text-white cursor-pointer transition-colors"
        >
          ← Back to Fulfillment
        </button>

        <button
          type="button"
          onClick={onConfirmAndProceed}
          className="px-6 py-3 rounded-full bg-[#48e0d8] text-black font-extrabold text-sm uppercase tracking-wider border-2 border-black btn-press hover:bg-[#3cd0c8] transition-all flex items-center gap-2 cursor-pointer font-baloo shadow-xs"
        >
          <span>CONFIRM & PROCEED TO PAYMENT</span>
          <ArrowRight className="w-4 h-4 stroke-[2.5]" />
        </button>
      </div>
    </div>
  );
};
