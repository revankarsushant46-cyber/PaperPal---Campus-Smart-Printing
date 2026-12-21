import React, { useState } from 'react';
import { Shop, PrintPreferences, UploadedDoc } from '../types';
import {
  Eye,
  Grid,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  CheckCircle2,
  ArrowRight,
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
  doc,
  preferences,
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
    <div className="space-y-6 w-full">
      {/* Header Card */}
      <div className="bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-teal-600 dark:text-teal-400">
              Pre-Payment Review · Layout & Proofing
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-0.5">
              Print Preview: {doc.name}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {preferences.format} ({isA3 ? 'Large Format' : '210×297mm'}) · {preferences.printType.toUpperCase()} ({isColor ? 'Color Laser' : 'Grayscale'}) · {preferences.binding === 'none' ? 'No Binding' : `${preferences.binding} binding`} · Auto-rotated {doc.rotation}° · {totalPages} pages
            </p>
          </div>
        </div>
      </div>

      {/* Preview Canvas */}
      <div className="bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-5">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center bg-slate-100 dark:bg-slate-900 p-1 rounded-lg border border-slate-200/80 dark:border-slate-800 text-xs font-medium">
            <button
              type="button"
              onClick={() => setViewMode('single')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                viewMode === 'single'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Page-by-Page</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>All Pages ({totalPages})</span>
            </button>
          </div>

          {viewMode === 'single' && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrevPage}
                disabled={currentPage === 1}
                aria-label="Previous Page"
                className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 text-slate-700 dark:text-slate-200" />
              </button>
              <span className="text-xs font-semibold px-2 text-slate-800 dark:text-slate-200 tabular-nums">
                Page {currentPage} of {totalPages}
              </span>
              <button
                type="button"
                onClick={handleNextPage}
                disabled={currentPage === totalPages}
                aria-label="Next Page"
                className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4 text-slate-700 dark:text-slate-200" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowMarginGuides(!showMarginGuides)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                showMarginGuides
                  ? 'bg-teal-50 dark:bg-teal-950/50 border-teal-500 text-teal-800 dark:text-teal-300 font-semibold'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <span>Safe Margins: {showMarginGuides ? 'ON' : 'OFF'}</span>
            </button>

            {viewMode === 'single' && (
              <div className="flex items-center bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800 p-0.5">
                <button
                  type="button"
                  onClick={() => setZoomLevel(Math.max(75, zoomLevel - 25))}
                  aria-label="Zoom Out"
                  className="p-1.5 hover:bg-white dark:hover:bg-slate-800 rounded text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-medium px-2 text-slate-700 dark:text-slate-200 tabular-nums">{zoomLevel}%</span>
                <button
                  type="button"
                  onClick={() => setZoomLevel(Math.min(150, zoomLevel + 25))}
                  aria-label="Zoom In"
                  className="p-1.5 hover:bg-white dark:hover:bg-slate-800 rounded text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Document Stage */}
        <div className="bg-slate-100 dark:bg-[#080f14] p-6 sm:p-10 rounded-md border border-slate-200 dark:border-slate-800 min-h-[480px] flex items-center justify-center overflow-auto">
          {viewMode === 'single' ? (
            <div
              className={`relative bg-white border border-slate-300 shadow-lg transition-all duration-150 origin-center ${
                isA3 ? 'w-[360px] sm:w-[460px] h-[500px] sm:h-[620px]' : 'w-[300px] sm:w-[390px] h-[420px] sm:h-[540px]'
              }`}
              style={{
                transform: `scale(${zoomLevel / 100}) rotate(${doc.rotation}deg)`,
                filter: isColor ? 'none' : 'grayscale(100%) contrast(105%)',
              }}
            >
              {isSpiral && (
                <div className="absolute left-1.5 top-4 bottom-4 w-4 flex flex-col justify-between items-center z-20 pointer-events-none">
                  {Array.from({ length: 18 }).map((_, i) => (
                    <div
                      key={i}
                      className="w-2.5 h-2.5 rounded-full bg-slate-700 border border-slate-900"
                    />
                  ))}
                </div>
              )}

              {isStaple && (
                <div className="absolute left-4 top-4 w-6 h-1.5 bg-slate-400 border border-slate-600 rounded-xs transform -rotate-45 z-20 pointer-events-none" />
              )}

              {showMarginGuides && (
                <div
                  className={`absolute inset-4 border border-dashed border-emerald-500 pointer-events-none z-10 ${
                    isSpiral ? 'left-8' : ''
                  }`}
                >
                  <span className="absolute top-1 right-1 text-[9px] font-semibold text-emerald-700 bg-white/90 px-1.5 py-0.5 rounded">
                    Safe Printable Area (15mm)
                  </span>
                </div>
              )}

              <div
                className={`w-full h-full p-6 sm:p-8 flex flex-col justify-between text-slate-900 select-none ${
                  isSpiral ? 'pl-10' : ''
                }`}
              >
                {currentPage === 1 ? (
                  <div className="flex flex-col justify-between h-full text-center">
                    <div className="pt-4">
                      <div className="w-12 h-12 mx-auto rounded-md bg-slate-900 text-teal-400 flex items-center justify-center font-bold text-xs mb-3">
                        IIT
                      </div>
                      <div className="text-[10px] uppercase font-semibold tracking-widest text-slate-500">
                        Department of Computer Science & Engineering
                      </div>
                      <h2 className="text-lg sm:text-xl font-bold mt-4 leading-tight text-slate-900">
                        {doc.name.replace(/\.[^/.]+$/, '').replace(/_/g, ' ')}
                      </h2>
                      <div className="w-14 h-0.5 bg-teal-600 mx-auto my-3" />
                      <p className="text-[10px] text-slate-600 max-w-[230px] mx-auto leading-relaxed">
                        A Comprehensive Study on Deep Learning Architectures, Kernel Optimization & Autonomous Systems.
                      </p>
                    </div>
                    <div className="border-t border-slate-200 pt-4 text-[10px] space-y-1">
                      <p className="font-semibold text-slate-900">Submitted by: Alex Verma</p>
                      <p className="text-slate-500">Roll No: 2024CSB1042 · Section 3A</p>
                      <p className="text-slate-400">Academic Year 2026–2027</p>
                    </div>
                    <div className="text-[9px] text-slate-400 font-mono">
                      Page 1 of {totalPages}
                    </div>
                  </div>
                ) : currentPage === 2 ? (
                  <div className="flex flex-col justify-between h-full text-left">
                    <div>
                      <div className="text-[11px] font-bold text-slate-900 uppercase tracking-wider pb-1 border-b border-slate-300">
                        1. Problem Formulation & Objective
                      </div>
                      <p className="text-[9px] text-slate-700 mt-2 leading-relaxed">
                        {'Let D = {(x_i, y_i)} denote the training corpus where x_i in R^d and y_i in {0, 1}. We optimize the objective loss function across mini-batches.'}
                      </p>
                      <div className="my-3 p-2.5 bg-slate-50 rounded border border-slate-200 text-center font-mono text-[9px] text-slate-800">
                        {'L(theta) = -(1/N) * sum [ y_i * log(y_hat_i) + (1 - y_i) * log(1 - y_hat_i) ]'}
                      </div>
                      <p className="text-[9px] text-slate-700 leading-relaxed">
                        The gradient propagation ensures convergence rate O(1 / sqrt(T)) under standard convexity constraints.
                      </p>
                    </div>
                    <div className="text-center text-[9px] text-slate-400 font-mono">
                      Page 2 of {totalPages}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col justify-between h-full text-left">
                    <div>
                      <div className="text-[11px] font-bold text-slate-900 uppercase tracking-wider pb-1 border-b border-slate-300">
                        {currentPage}. System Architecture & Benchmarks
                      </div>
                      <div className="my-3 p-3 bg-slate-50 rounded border border-slate-200">
                        <div className="text-[9px] font-semibold text-slate-700 mb-1.5">
                          Fig {currentPage}.1: Model Loss & Validation Curves
                        </div>
                        <div className="h-24 w-full bg-white border border-slate-200 rounded flex items-end justify-between px-2 pt-2 gap-1.5">
                          <div className="w-1/6 bg-teal-600 rounded-t h-4/5" />
                          <div className="w-1/6 bg-teal-500 rounded-t h-3/5" />
                          <div className="w-1/6 bg-teal-700 rounded-t h-2/5" />
                          <div className="w-1/6 bg-teal-400 rounded-t h-1/2" />
                          <div className="w-1/6 bg-slate-800 rounded-t h-1/3" />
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
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 gap-4 w-full max-h-[480px] overflow-y-auto p-2">
              {Array.from({ length: totalPages }).map((_, index) => {
                const pageNum = index + 1;
                const isSelected = pageNum === currentPage;
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => {
                      setCurrentPage(pageNum);
                      setViewMode('single');
                    }}
                    className={`bg-white rounded-lg border p-2.5 shadow-xs cursor-pointer hover:border-teal-500 transition-all flex flex-col justify-between h-40 text-left ${
                      isSelected ? 'border-teal-600 ring-2 ring-teal-500/30' : 'border-slate-200'
                    }`}
                    style={{ filter: isColor ? 'none' : 'grayscale(100%)' }}
                  >
                    <div className="text-[9px] font-semibold text-slate-500 pb-1 border-b border-slate-100">
                      Pg {pageNum}
                    </div>
                    <div className="space-y-1.5 my-auto">
                      <div className="w-3/4 h-1.5 bg-slate-300 rounded" />
                      <div className="w-full h-1 bg-slate-200 rounded" />
                      <div className="w-5/6 h-1 bg-slate-200 rounded" />
                      {pageNum === 1 ? (
                        <div className="w-8 h-8 rounded-full bg-slate-200 mx-auto my-1" />
                      ) : (
                        <div className="w-full h-8 bg-slate-100 border border-slate-200 rounded my-1" />
                      )}
                    </div>
                    <div className="text-[8px] text-center text-slate-400 font-mono">
                      {preferences.format}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Verification Checklist */}
        <div className="p-4 rounded-md bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Pre-Flight Layout Verified</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {totalPages} pages · {preferences.format} · {preferences.copies} {preferences.copies === 1 ? 'copy' : 'copies'} · {isColor ? 'Color' : 'B&W'} · {preferences.binding} binding
            </p>
          </div>

          <label className="flex items-center gap-2.5 cursor-pointer bg-white dark:bg-slate-900 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-teal-500 transition-colors">
            <input
              type="checkbox"
              checked={isConfirmed}
              onChange={(e) => setIsConfirmed(e.target.checked)}
              className="w-4 h-4 accent-teal-600 cursor-pointer"
            />
            <span className="text-xs font-medium text-slate-800 dark:text-slate-200 select-none">
              I confirm page layout & count ({totalPages} pgs)
            </span>
          </label>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="p-4 sm:p-5 rounded-lg bg-white dark:bg-[#101920] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shadow-xs">
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer transition-colors"
        >
          ← Back to Fulfillment
        </button>

        <button
          type="button"
          onClick={onConfirmAndProceed}
          className="px-6 py-3 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 font-semibold text-sm btn-press flex items-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <span>Confirm & Proceed to Payment</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
