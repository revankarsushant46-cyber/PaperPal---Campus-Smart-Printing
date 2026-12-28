import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { Loader2, AlertCircle } from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface PdfWordHighlight {
  id: string;
  word: string;
  isFocused: boolean;
}

interface ComputedRect {
  id: string;
  word: string;
  isFocused: boolean;
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface FocusedPdfRect {
  id: string;
  left: number;
  top: number;
  width: number;
  height: number;
}

export async function detectPdfPageCount(pdfUrl: string): Promise<number | null> {
  try {
    const task = pdfjsLib.getDocument({ url: pdfUrl });
    const doc = await task.promise;
    const count = doc.numPages;
    await task.destroy().catch(() => {});
    return count > 0 ? count : null;
  } catch {
    return null;
  }
}

interface RealPdfCanvasProps {
  pdfUrl: string;
  pageNumber: number;
  zoom: number;
  rotation?: number;
  isExcluded?: boolean;
  highlights?: PdfWordHighlight[];
  onSelectHighlight?: (id: string) => void;
  onPageCountDetected?: (count: number) => void;
  onFocusedRectChange?: (rect: FocusedPdfRect | null) => void;
}

export const RealPdfCanvas: React.FC<RealPdfCanvasProps> = ({
  pdfUrl,
  pageNumber,
  zoom,
  rotation = 0,
  isExcluded = false,
  highlights = [],
  onSelectHighlight,
  onPageCountDetected,
  onFocusedRectChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewportSize, setViewportSize] = useState<{ width: number; height: number }>({
    width: 680,
    height: 962,
  });
  const [rects, setRects] = useState<ComputedRect[]>([]);

  // 1. Load real binary PDF document
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setRects([]);

    const task = pdfjsLib.getDocument({ url: pdfUrl });
    task.promise
      .then((doc) => {
        if (cancelled) {
          task.destroy().catch(() => {});
          return;
        }
        setPdfDoc(doc);
        onPageCountDetected?.(doc.numPages);
        setLoading(false);
      })
      .catch((err) => {
        if (!cancelled) {
          console.error('Failed to load PDF:', err);
          setError('Could not render PDF preview inline. Please re-upload a valid PDF file.');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
      task.destroy().catch(() => {});
    };
  }, [pdfUrl]);

  // 2. Render active PDF page to HiDPI canvas (independent of which word is focused!)
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;

    const safePage = Math.max(1, Math.min(pdfDoc.numPages, pageNumber));

    pdfDoc
      .getPage(safePage)
      .then(async (page) => {
        if (cancelled || !canvasRef.current) return;

        const unscaled = page.getViewport({ scale: 1, rotation });
        const targetWidth = Math.round(6.8 * zoom);
        const scale = targetWidth / unscaled.width;
        const viewport = page.getViewport({ scale, rotation });

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const canvas = canvasRef.current;
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;
        setViewportSize({
          width: Math.floor(viewport.width),
          height: Math.floor(viewport.height),
        });

        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, viewport.width, viewport.height);

        renderTask = page.render({
          canvasContext: ctx,
          viewport,
          canvas,
        });
        await renderTask.promise;
      })
      .catch((err) => {
        if (err?.name !== 'RenderingCancelledException' && !cancelled) {
          console.error('PDF page render error:', err);
        }
      });

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [pdfDoc, pageNumber, zoom, rotation]);

  // 3. Compute exact flag-only word highlight rectangles independently from canvas painting
  useEffect(() => {
    if (!pdfDoc) return;
    if (highlights.length === 0) {
      setRects([]);
      return;
    }

    let cancelled = false;
    const safePage = Math.max(1, Math.min(pdfDoc.numPages, pageNumber));

    pdfDoc
      .getPage(safePage)
      .then(async (page) => {
        if (cancelled) return;
        const unscaled = page.getViewport({ scale: 1, rotation });
        const targetWidth = Math.round(6.8 * zoom);
        const scale = targetWidth / unscaled.width;
        const viewport = page.getViewport({ scale, rotation });

        const textContent = await page.getTextContent();
        if (cancelled) return;

        // Measure proportional glyph offsets on an offscreen canvas so boxes never drift
        const measureCanvas = document.createElement('canvas');
        const measureCtx = measureCanvas.getContext('2d');

        const computed: ComputedRect[] = [];

        for (const hl of highlights) {
          const needle = hl.word.toLowerCase();
          if (!needle) continue;

          for (const rawItem of textContent.items) {
            if (!('str' in rawItem) || !rawItem.str) continue;
            const hay = rawItem.str.toLowerCase();
            const matchPos = hay.indexOf(needle);
            if (matchPos === -1) continue;

            const tx = pdfjsLib.Util.transform(viewport.transform, rawItem.transform);
            const fontHeight = Math.hypot(tx[2], tx[3]) || 12;
            const totalItemWidth = (rawItem.width || 0) * scale;
            const totalLen = Math.max(1, rawItem.str.length);

            let leftOffset = (matchPos / totalLen) * totalItemWidth;
            let boxWidth = (hl.word.length / totalLen) * totalItemWidth;

            if (measureCtx && totalItemWidth > 0) {
              measureCtx.font = `${Math.max(8, fontHeight)}px Helvetica, Arial, sans-serif`;
              const fullW = measureCtx.measureText(rawItem.str).width;
              if (fullW > 0) {
                const ratio = totalItemWidth / fullW;
                leftOffset = measureCtx.measureText(rawItem.str.slice(0, matchPos)).width * ratio;
                boxWidth =
                  measureCtx.measureText(rawItem.str.slice(matchPos, matchPos + hl.word.length))
                    .width * ratio;
              }
            }

            const padX = 3;
            const padY = 2;
            computed.push({
              id: hl.id,
              word: hl.word,
              isFocused: hl.isFocused,
              left: tx[4] + leftOffset - padX,
              top: tx[5] - fontHeight * 0.88 - padY,
              width: Math.max(18, boxWidth + padX * 2),
              height: Math.max(12, fontHeight * 1.12 + padY * 2),
            });
            break;
          }
        }

        if (!cancelled) {
          setRects(computed);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.error('PDF text highlight lookup failed:', err);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [pdfDoc, pageNumber, zoom, rotation, highlights]);

  // Notify parent of focused highlight coordinates so only the preview container scrolls on flag/page change (never on zoom)
  useEffect(() => {
    const focused = rects.find((r) => r.isFocused);
    if (focused) {
      onFocusedRectChange?.({
        id: focused.id,
        left: focused.left,
        top: focused.top,
        width: focused.width,
        height: focused.height,
      });
    } else {
      onFocusedRectChange?.(null);
    }
  }, [rects, onFocusedRectChange]);

  if (error) {
    return (
      <div className="w-full max-w-xl py-16 px-6 text-center space-y-2 rounded-md border border-amber-200 dark:border-amber-800/70 bg-amber-50/60 dark:bg-amber-950/30">
        <AlertCircle className="w-7 h-7 text-amber-600 dark:text-amber-400 mx-auto" />
        <p className="text-sm font-semibold text-slate-900 dark:text-white">{error}</p>
      </div>
    );
  }

  return (
    <div
      style={{
        width: `${viewportSize.width}px`,
        height: `${viewportSize.height}px`,
      }}
      className={`relative shrink-0 bg-white rounded-xs shadow-[0_24px_60px_-20px_rgba(0,0,0,0.45)] border border-slate-200 overflow-hidden transition-opacity ${
        isExcluded ? 'opacity-35' : 'opacity-100'
      }`}
    >
      {loading && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-white/95">
          <Loader2 className="w-6 h-6 text-teal-600 animate-spin" />
          <span className="text-xs font-semibold text-slate-600">Rendering PDF page…</span>
        </div>
      )}

      <canvas ref={canvasRef} className="block w-full h-full" />

      {/* Direct Flag-Only Word Highlight Overlays computed from real PDF text coordinates */}
      {rects.map((rect) => (
        <button
          key={rect.id}
          type="button"
          onClick={() => onSelectHighlight?.(rect.id)}
          title={`Flagged spelling word: ${rect.word}`}
          style={{
            left: `${rect.left}px`,
            top: `${rect.top}px`,
            width: `${rect.width}px`,
            height: `${rect.height}px`,
          }}
          className={`absolute z-10 rounded-[2px] cursor-pointer transition-colors ${
            rect.isFocused
              ? 'bg-amber-400/38 ring-2 ring-rose-500 shadow-[0_0_0_4px_rgba(245,158,11,0.28)]'
              : 'bg-amber-300/32 ring-1 ring-amber-500/85 hover:bg-amber-400/45'
          }`}
        >
          {rect.isFocused && (
            <span className="pointer-events-none absolute -top-5 left-0 px-1.5 py-0.5 rounded-xs bg-rose-600 text-white text-[9px] font-bold uppercase tracking-wider whitespace-nowrap shadow-sm">
              Flagged
            </span>
          )}
        </button>
      ))}

      {isExcluded && (
        <div className="absolute inset-0 z-20 bg-slate-900/20 flex items-center justify-center pointer-events-none">
          <span className="px-3 py-1.5 rounded-md bg-slate-900 text-white text-xs font-bold uppercase tracking-wider">
            Page Skipped
          </span>
        </div>
      )}
    </div>
  );
};
