import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw, Check, Square, Grid, RotateCw, Sparkles, Layers, ListChecks } from 'lucide-react';

interface PdfPagePreviewGalleryProps {
  file: File;
  selectedPages: Set<number>; // 0-indexed page indices
  onChangeSelected: (selected: Set<number>) => void;
  rotations?: Map<number, number>; // optional, for RotateTool
  onRotatePage?: (index: number) => void; // optional, for RotateTool
  densityAnalyses?: Array<{ pageIndex: number; hasDensity: boolean; score: number; reasons: string[] }> | null;
  mode: 'select' | 'rotate';
}

interface PdfPageThumbnailProps {
  pdfDoc: any;
  pageIndex: number; // 0-indexed
  rotation?: number;
}

const PdfPageThumbnail: React.FC<PdfPageThumbnailProps> = ({ pdfDoc, pageIndex, rotation = 0 }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [renderState, setRenderState] = useState<'idle' | 'rendering' | 'success' | 'failed'>('idle');

  useEffect(() => {
    let active = true;
    const renderPage = async () => {
      if (!pdfDoc || !canvasRef.current) return;
      setRenderState('rendering');
      try {
        const page = await pdfDoc.getPage(pageIndex + 1);
        
        // Render at a sensible thumbnail scale (0.35)
        const viewport = page.getViewport({ scale: 0.35 });
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        if (!context) return;
        
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        
        const renderContext = {
          canvasContext: context,
          viewport: viewport,
        };
        await page.render(renderContext).promise;
        if (active) {
          setRenderState('success');
        }
      } catch (err) {
        console.error(`Preview Page ${pageIndex + 1} render failed:`, err);
        if (active) {
          setRenderState('failed');
        }
      }
    };

    renderPage();
    return () => {
      active = false;
    };
  }, [pdfDoc, pageIndex]);

  return (
    <div className="relative w-full aspect-[3/4] flex items-center justify-center bg-gray-50 rounded-lg overflow-hidden border border-gray-100/60 p-1">
      {renderState === 'rendering' && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/80 z-10">
          <RefreshCw className="w-4 h-4 text-rose-500 animate-spin" />
        </div>
      )}
      {renderState === 'failed' && (
        <span className="text-[10px] font-bold text-gray-300">No Preview</span>
      )}
      <canvas
        ref={canvasRef}
        style={{ transform: `rotate(${rotation}deg)` }}
        className="max-w-full max-h-full object-contain transition-transform duration-300 shadow-xs rounded bg-white"
      />
    </div>
  );
};

export default function PdfPagePreviewGallery({
  file,
  selectedPages,
  onChangeSelected,
  rotations,
  onRotatePage,
  densityAnalyses,
  mode,
}: PdfPagePreviewGalleryProps) {
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pageCount, setPageCount] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const loadPdfJsAndFile = async () => {
      try {
        if (!(window as any).pdfjsLib) {
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
            script.onload = () => resolve();
            script.onerror = () => reject(new Error('Failed to load PDF visual rendering engine from CDN.'));
            document.head.appendChild(script);
          });
        }

        const pdfjsLib = (window as any).pdfjsLib;
        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

        const fileReader = new FileReader();
        const arrayBufferPromise = new Promise<ArrayBuffer>((resolve, reject) => {
          fileReader.onload = () => resolve(fileReader.result as ArrayBuffer);
          fileReader.onerror = () => reject(new Error('File buffer loading failed'));
        });
        fileReader.readAsArrayBuffer(file);

        const buffer = await arrayBufferPromise;
        const loadingTask = pdfjsLib.getDocument({ data: buffer });
        const doc = await loadingTask.promise;

        if (active) {
          setPdfDoc(doc);
          setPageCount(doc.numPages);
          setLoading(false);
        }
      } catch (err: any) {
        console.error(err);
        if (active) {
          setError(err.message || 'Error occurred while executing page analyzer rendering.');
          setLoading(false);
        }
      }
    };

    loadPdfJsAndFile();

    return () => {
      active = false;
    };
  }, [file]);

  const selectPreset = (type: 'all' | 'none' | 'odd' | 'even' | 'flagged') => {
    const nextSet = new Set<number>();
    if (type === 'all') {
      for (let i = 0; i < pageCount; i++) nextSet.add(i);
    } else if (type === 'odd') {
      for (let i = 0; i < pageCount; i += 2) nextSet.add(i);
    } else if (type === 'even') {
      for (let i = 1; i < pageCount; i += 2) nextSet.add(i);
    } else if (type === 'flagged' && densityAnalyses) {
      densityAnalyses.forEach(analysis => {
        if (analysis.hasDensity) {
          nextSet.add(analysis.pageIndex);
        }
      });
    }
    onChangeSelected(nextSet);
  };

  const togglePage = (idx: number) => {
    const nextSet = new Set<number>(selectedPages);
    if (nextSet.has(idx)) {
      nextSet.delete(idx);
    } else {
      nextSet.add(idx);
    }
    onChangeSelected(nextSet);
  };

  if (loading) {
    return (
      <div className="p-8 bg-gray-50 rounded-2xl border border-gray-100/80 flex flex-col items-center justify-center gap-3 text-center animate-pulse">
        <RefreshCw className="w-6 h-6 text-gray-400 animate-spin" />
        <span className="text-xs text-gray-500 font-semibold uppercase tracking-wider">Generating high-fidelity visual layout previews...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-5 bg-amber-50 rounded-2xl border border-amber-100 flex flex-col items-center justify-center text-center">
        <span className="text-xl">⚠️</span>
        <p className="text-xs text-amber-800 font-semibold mt-1">Interactive visual previews are temporarily unavailable.</p>
        <p className="text-[10px] text-amber-600 mt-0.5">{error}. You can still proceed with entering text page ranges.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4" id="pdf-visual-gallery-wrapper">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-b border-gray-100 pb-3">
        <div className="flex items-center gap-2">
          <Grid className="w-4 h-4 text-gray-400" />
          <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider">
            {mode === 'rotate' ? 'Visual Page Rotation Panel' : 'Interactive Page Selector'}
          </h3>
        </div>

        {mode === 'select' && (
          <div className="flex flex-wrap items-center gap-1.5 self-end sm:self-auto">
            <span className="text-[10px] text-gray-400 font-semibold mr-1">Select:</span>
            <button
              type="button"
              onClick={() => selectPreset('all')}
              className="px-2 py-1 text-[10px] font-bold bg-gray-50 hover:bg-gray-100 text-gray-600 rounded-lg cursor-pointer transition-all border border-gray-200/50"
            >
              All
            </button>
            <button
              type="button"
              onClick={() => selectPreset('none')}
              className="px-2 py-1 text-[10px] font-bold bg-gray-50 hover:bg-gray-100 text-gray-600 rounded-lg cursor-pointer transition-all border border-gray-200/50"
            >
              None
            </button>
            <button
              type="button"
              onClick={() => selectPreset('odd')}
              className="px-2 py-1 text-[10px] font-bold bg-gray-50 hover:bg-gray-100 text-gray-600 rounded-lg cursor-pointer transition-all border border-gray-200/50"
            >
              Odds
            </button>
            <button
              type="button"
              onClick={() => selectPreset('even')}
              className="px-2 py-1 text-[10px] font-bold bg-gray-50 hover:bg-gray-100 text-gray-600 rounded-lg cursor-pointer transition-all border border-gray-200/50"
            >
              Evens
            </button>
            {densityAnalyses && densityAnalyses.some(a => a.hasDensity) && (
              <button
                type="button"
                onClick={() => selectPreset('flagged')}
                className="px-2 py-1 text-[10px] font-bold bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-700 rounded-lg cursor-pointer flex items-center gap-1 transition-all"
              >
                <Sparkles className="w-2.5 h-2.5" />
                <span>Flagged ({densityAnalyses.filter(a => a.hasDensity).length})</span>
              </button>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 max-h-96 overflow-y-auto p-3 bg-gray-50 rounded-2xl border border-gray-100">
        {Array.from({ length: pageCount }).map((_, idx) => {
          const isSelected = selectedPages.has(idx);
          const rot = rotations?.get(idx) || 0;
          const analysis = densityAnalyses?.find(a => a.pageIndex === idx);

          return (
            <div
              key={idx}
              onClick={() => {
                if (mode === 'rotate' && onRotatePage) {
                  onRotatePage(idx);
                } else {
                  togglePage(idx);
                }
              }}
              className={`group relative flex flex-col items-center justify-between p-3 bg-white border rounded-2xl shadow-xs transition-all duration-200 cursor-pointer ${
                isSelected
                  ? 'border-indigo-500 bg-indigo-50/10 shadow-sm ring-1 ring-indigo-500/20'
                  : 'border-gray-150 hover:border-gray-300 hover:shadow-sm'
              }`}
            >
              {/* Badge/Check Indicator in standard Mode */}
              {mode === 'select' && (
                <div className={`absolute top-2 right-2 z-10 w-5 h-5 rounded-full flex items-center justify-center border transition-all ${
                  isSelected
                    ? 'bg-indigo-600 border-indigo-600 text-white'
                    : 'bg-white/80 border-gray-200 text-transparent group-hover:text-gray-300'
                }`}>
                  <Check className="w-3 h-3 stroke-[3px]" />
                </div>
              )}

              {/* Rotate interactive hover overlay in rotate Mode */}
              {mode === 'rotate' && (
                <div className="absolute top-2 right-2 z-10 w-6 h-6 rounded-full bg-white/90 border border-gray-100 hover:border-indigo-300 flex items-center justify-center text-gray-500 hover:text-indigo-600 shadow-xs transition-all">
                  <RotateCw className="w-3 h-3 group-hover:rotate-45 transition-transform" />
                </div>
              )}

              {/* High Density analysis diagnostic indicators */}
              {analysis && analysis.hasDensity && (
                <div className="absolute top-2 left-2 z-10 bg-amber-500 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5 shadow-sm border border-amber-400">
                  <Sparkles className="w-2 h-2 fill-current" />
                  <span>DENSITY: {analysis.score}%</span>
                </div>
              )}

              <div className="w-full flex-1 flex items-center justify-center p-1">
                <PdfPageThumbnail pdfDoc={pdfDoc} pageIndex={idx} rotation={rot} />
              </div>

              <div className="mt-2 text-center w-full">
                <span className={`text-[11px] font-bold block ${isSelected ? 'text-indigo-900 font-extrabold' : 'text-gray-700'}`}>
                  Page {idx + 1}
                </span>
                {mode === 'rotate' && (
                  <span className="text-[9px] text-gray-400 font-bold block mt-0.5">{rot}° angle</span>
                )}
                {analysis && analysis.hasDensity && (
                  <span className="text-[8px] text-amber-600 font-medium block truncate max-w-full leading-tight mt-0.5" title={analysis.reasons.join(', ')}>
                    {analysis.reasons[0]}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {mode === 'select' && (
        <p className="text-[10px] text-gray-400 text-center font-medium">
          💡 Click pages to select/deselect individually, or use presets above.
        </p>
      )}
      {mode === 'rotate' && (
        <p className="text-[10px] text-gray-400 text-center font-medium">
          🔄 Click individual page cards to rotate them clockwise by 90°.
        </p>
      )}
    </div>
  );
}
