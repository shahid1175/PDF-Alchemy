import React, { useState } from 'react';
import { Upload, FileText, CheckCircle, Download, RefreshCw, Layers, ShieldCheck, Settings } from 'lucide-react';
import { getPDFPageCount, removeBackgroundFromPDF, analyzePDFBackgroundDensity, PageBackgroundAnalysis } from '../../utils/pdfWorkers';
import PdfPagePreviewGallery from './PdfPagePreviewGallery';

function parsePageRange(rangeStr: string, maxPages: number): number[] {
  const result = new Set<number>();
  const normalized = rangeStr.replace(/\s+/g, '').toLowerCase();

  if (!normalized) return [];

  if (normalized === 'odd' || normalized === 'odds') {
    for (let i = 1; i <= maxPages; i += 2) {
      result.add(i - 1);
    }
    return Array.from(result).sort((a, b) => a - b);
  }
  if (normalized === 'even' || normalized === 'evens') {
    for (let i = 2; i <= maxPages; i += 2) {
      result.add(i - 1);
    }
    return Array.from(result).sort((a, b) => a - b);
  }

  const parts = normalized.split(',');
  for (const part of parts) {
    if (/^\d+$/.test(part)) {
      const pageNum = parseInt(part, 10);
      if (pageNum >= 1 && pageNum <= maxPages) {
        result.add(pageNum - 1);
      }
    } else if (/^\d+-\d+$/.test(part)) {
      const [startStr, endStr] = part.split('-');
      const start = parseInt(startStr, 10);
      const end = parseInt(endStr, 10);
      const from = Math.min(start, end);
      const to = Math.max(start, end);
      
      for (let i = from; i <= to; i++) {
        if (i >= 1 && i <= maxPages) {
          result.add(i - 1);
        }
      }
    }
  }
  return Array.from(result).sort((a, b) => a - b);
}

function indicesToRangesString(indices: Set<number>): string {
  const sorted = Array.from(indices).sort((a, b) => a - b);
  if (sorted.length === 0) return '';
  const rangesList: string[] = [];
  let start = sorted[0];
  let prev = sorted[0];

  for (let i = 1; i <= sorted.length; i++) {
    const curr = sorted[i];
    if (curr === prev + 1) {
      prev = curr;
    } else {
      if (start === prev) {
        rangesList.push(`${start + 1}`);
      } else {
        rangesList.push(`${start + 1}-${prev + 1}`);
      }
      start = curr;
      prev = curr;
    }
  }
  return rangesList.join(', ');
}

function rangesStringToIndices(rangesStr: string, total: number): Set<number> {
  const result = new Set<number>();
  const normalized = rangesStr.replace(/\s+/g, '').toLowerCase();
  if (!normalized) return result;

  if (normalized === 'odd' || normalized === 'odds') {
    for (let i = 1; i <= total; i += 2) {
      result.add(i - 1);
    }
    return result;
  }
  if (normalized === 'even' || normalized === 'evens') {
    for (let i = 2; i <= total; i += 2) {
      result.add(i - 1);
    }
    return result;
  }

  const parts = normalized.split(',');
  for (const part of parts) {
    if (/^\d+$/.test(part)) {
      const pageNum = parseInt(part, 10);
      if (pageNum >= 1 && pageNum <= total) {
        result.add(pageNum - 1);
      }
    } else if (/^\d+-\d+$/.test(part)) {
      const [startStr, endStr] = part.split('-');
      const start = parseInt(startStr, 10);
      const end = parseInt(endStr, 10);
      const from = Math.min(start, end);
      const to = Math.max(start, end);
      for (let i = from; i <= to; i++) {
        if (i >= 1 && i <= total) {
          result.add(i - 1);
        }
      }
    }
  }
  return result;
}

export default function RemoveBackgroundTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedBlobUrl, setSavedBlobUrl] = useState<string | null>(null);

  // Background density analysis state
  const [analyses, setAnalyses] = useState<PageBackgroundAnalysis[] | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Settings
  const [removeSolidColors, setRemoveSolidColors] = useState(true);
  const [removeBackgroundImages, setRemoveBackgroundImages] = useState(true);
  const [removeAllImages, setRemoveAllImages] = useState(false);
  const [forceHighContrast, setForceHighContrast] = useState(false);

  // Page selection settings
  const [pageMode, setPageMode] = useState<'all' | 'custom'>('all');
  const [pageRangeInput, setPageRangeInput] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    const selected = e.target.files[0];
    setError(null);
    setSavedBlobUrl(null);
    setAnalyses(null);

    if (selected.type !== 'application/pdf') {
      setError('Only PDF documents are supported.');
      return;
    }

    setFile(selected);
    setIsLoading(true);

    try {
      const count = await getPDFPageCount(selected);
      setPageCount(count);

      // Trigger multi-layer diagnostic scan in the background
      setIsAnalyzing(true);
      const densityResults = await analyzePDFBackgroundDensity(selected);
      setAnalyses(densityResults);

      const highDensityPages = densityResults.filter(a => a.hasDensity).map(a => a.pageIndex + 1);
      if (highDensityPages.length > 0 && highDensityPages.length < count) {
        // Automatically preheat custom range settings with high density pages and notify the user
        setPageRangeInput(highDensityPages.join(', '));
      }
    } catch (err) {
      setError('Could not read PDF. Ensure it is not encrypted.');
      setFile(null);
    } finally {
      setIsLoading(false);
      setIsAnalyzing(false);
    }
    
    e.target.value = '';
  };

  const handleRemoveBackgrounds = async () => {
    if (!file) return;
    setIsProcessing(true);
    setError(null);

    try {
      let pagesToProcess: number[] | undefined = undefined;
      if (pageMode === 'custom' && pageCount) {
        const parsed = parsePageRange(pageRangeInput, pageCount);
        if (parsed.length === 0) {
          throw new Error('Please enter a valid page range (e.g., 1-3, 5, 8) or select "All Pages" to continue.');
        }
        pagesToProcess = parsed;
      }

      const resBytes = await removeBackgroundFromPDF(file, {
        removeSolidColors,
        removeBackgroundImages,
        removeAllImages,
        forceHighContrast,
        pages: pagesToProcess,
      });

      const blob = new Blob([resBytes], { type: 'application/pdf' });
      setSavedBlobUrl(URL.createObjectURL(blob));
    } catch (err: any) {
      setError(err?.message || 'Error occurred while cleaning background layers.');
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadProcessed = () => {
    if (!savedBlobUrl || !file) return;
    const link = document.createElement('a');
    link.href = savedBlobUrl;
    const baseName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
    link.download = `${baseName}_white_bg.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const resetAll = () => {
    setFile(null);
    setPageCount(null);
    setRemoveSolidColors(true);
    setRemoveBackgroundImages(true);
    setRemoveAllImages(false);
    setForceHighContrast(false);
    setPageMode('all');
    setPageRangeInput('');
    setSavedBlobUrl(null);
    setError(null);
    setAnalyses(null);
    setIsAnalyzing(false);
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 max-w-3xl mx-auto" id="remove-background-tool-container">
      <div className="flex items-center gap-3 border-b border-gray-100 pb-4 mb-6">
        <div className="p-3 bg-sky-50 rounded-xl text-sky-600">
          <Layers className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-900 tracking-tight" id="remove-background-tool-title">Remove PDF Backgrounds</h2>
          <p className="text-xs text-gray-500">Wipe out background solid colors, decorative texture images, and optimize files with crisp white/black readability layers.</p>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-xl border border-red-100 text-sm">
          {error}
        </div>
      )}

      {!file ? (
        <div className="mb-6">
          <label className="border-2 border-dashed border-gray-200 hover:border-sky-400 bg-gray-50/50 hover:bg-sky-50/50 transition-all rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer gap-3 text-center group">
            <input
              type="file"
              accept="application/pdf"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-xs border border-gray-100 py-2 group-hover:scale-105 transition-transform">
              <Upload className="w-5 h-5 text-gray-400 group-hover:text-sky-600" />
            </div>
            <div>
              <span className="text-sm font-semibold text-gray-800 block">Click to select PDF</span>
              <span className="text-xs text-gray-400">or drop PDF file here to optimize backgrounds</span>
            </div>
          </label>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100/80">
            <div className="flex items-center gap-3 overflow-hidden pr-3">
              <div className="p-2 bg-sky-100 rounded-lg text-sky-600 shrink-0">
                <FileText className="w-4 h-4 text-sky-600" />
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-semibold text-gray-800 truncate" title={file.name}>{file.name}</p>
                <p className="text-xs text-gray-400">
                  {isLoading ? 'Reading properties...' : `${pageCount} pages total`}
                </p>
              </div>
            </div>
            
            <button
              onClick={resetAll}
              className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded-lg transition-colors shrink-0 cursor-pointer"
            >
              Change File
            </button>
          </div>

          {/* Background Density Diagnostic Analyzer Report */}
          {isAnalyzing && (
            <div className="p-4 bg-sky-50 rounded-xl border border-sky-100 flex items-center gap-3 animate-pulse">
              <RefreshCw className="w-4 h-4 text-sky-600 animate-spin" />
              <span className="text-xs text-sky-800 font-semibold">Running multi-layer background density scan across content streams...</span>
            </div>
          )}

          {analyses && analyses.some(a => a.hasDensity) && (
            <div className="p-4 bg-amber-50/75 rounded-2xl border border-amber-100 space-y-3">
              <div className="flex items-start gap-2.5">
                <span className="text-lg">💡</span>
                <div>
                  <h4 className="text-xs font-bold text-amber-800 uppercase tracking-wider">Background Density Radar Alert</h4>
                  <p className="text-xs text-amber-700 leading-relaxed mt-0.5">
                    We scanned the layout layer streams and identified heavy background graphics or image wallpaper structures on the following pages:
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {analyses.map((a, i) => {
                  if (!a.hasDensity) return null;
                  return (
                    <div key={i} className="px-2.5 py-1.5 bg-white border border-amber-200/80 rounded-xl text-xs flex flex-col gap-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-gray-800">Page {a.pageIndex + 1}</span>
                        <span className="text-[10px] uppercase font-bold text-amber-600 px-1 bg-amber-50 rounded-md">
                          Score: {a.score}%
                        </span>
                      </div>
                      <div className="text-[10px] text-gray-400">
                        {a.reasons.join(', ')}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const highDensityPages = analyses.filter(a => a.hasDensity).map(a => a.pageIndex + 1);
                    setPageMode('custom');
                    setPageRangeInput(highDensityPages.join(', '));
                    setSavedBlobUrl(null);
                  }}
                  className="px-3 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-800 text-[10px] font-bold rounded-lg transition-colors cursor-pointer"
                >
                  Adjust selection to only target these flagged pages
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPageMode('all');
                    setSavedBlobUrl(null);
                  }}
                  className="px-3 py-1.5 bg-white hover:bg-gray-50 border border-gray-200 text-gray-600 text-[10px] font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  Keep all pages selected
                </button>
              </div>
            </div>
          )}

          {analyses && !analyses.some(a => a.hasDensity) && (
            <div className="p-4 bg-emerald-50/50 rounded-2xl border border-emerald-100/60 flex items-start gap-2.5">
              <span className="text-lg">✨</span>
              <div>
                <h4 className="text-xs font-bold text-emerald-800 uppercase tracking-wider">Background Diagnostics: Clean</h4>
                <p className="text-xs text-emerald-700 leading-relaxed mt-0.5">
                  Content stream analysis indicates the visual layer coordinates are mostly clean. If you still see overlays or wallpapers, check the image and contrast settings below.
                </p>
              </div>
            </div>
          )}

          <div className="p-5 bg-gray-50 rounded-2xl border border-gray-100/80 space-y-4">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">
              Background Optimization Levels
            </h3>

            <div className="space-y-3.5">
              <label className="flex items-start gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={removeSolidColors}
                  onChange={(e) => { setRemoveSolidColors(e.target.checked); setSavedBlobUrl(null); }}
                  className="mt-0.5 rounded text-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
                <div>
                  <span className="text-sm font-semibold text-gray-800 block">Strip Solid Vector Background Shapes</span>
                  <span className="text-xs text-gray-400">Locates full-screen rectangle path renders at the root of content streams and clears them, forcing a pure white canvas background.</span>
                </div>
              </label>

              <label className="flex items-start gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={removeBackgroundImages}
                  disabled={removeAllImages}
                  onChange={(e) => { setRemoveBackgroundImages(e.target.checked); setSavedBlobUrl(null); }}
                  className="mt-0.5 rounded text-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-500 disabled:opacity-40"
                />
                <div>
                  <span className={`text-sm font-semibold text-gray-800 block ${removeAllImages ? 'text-gray-400' : ''}`}>Remove Background Images / Textured Overlays</span>
                  <span className="text-xs text-gray-400">Scans resource dictionaries for large image XObjects (dimensions &gt;300px) and removes them while preserving small logo images or inline icons.</span>
                </div>
              </label>

              <label className="flex items-start gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={removeAllImages}
                  onChange={(e) => {
                    setRemoveAllImages(e.target.checked);
                    if (e.target.checked) setRemoveBackgroundImages(true);
                    setSavedBlobUrl(null);
                  }}
                  className="mt-0.5 rounded text-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
                <div>
                  <span className="text-sm font-semibold text-gray-800 block text-red-700">Completely Strip All Embedded Image Objects</span>
                  <span className="text-xs text-gray-400">Saves the maximum data weight. Removes all pictures, textures, photos, and drawings — ideal for preparing file pages for high-contrast reading or OCR scanners.</span>
                </div>
              </label>

              <label className="flex items-start gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={forceHighContrast}
                  onChange={(e) => { setForceHighContrast(e.target.checked); setSavedBlobUrl(null); }}
                  className="mt-0.5 rounded text-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
                <div>
                  <span className="text-sm font-semibold text-gray-800 block">Force Crunchy High-Contrast Text Layer</span>
                  <span className="text-xs text-gray-400">Rewrites the text and vector color strokes (`rg`/`k` operators) Case-Insensitively from colored streams into deep pitch black, rendering extremely dark characters on white.</span>
                </div>
              </label>
            </div>

            {/* Target Pages Selection */}
            <div className="border-t border-gray-200/50 pt-4 mt-4 space-y-4">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                Target Pages Selection
              </h3>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => { setPageMode('all'); setSavedBlobUrl(null); }}
                  className={`flex-1 py-2 px-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    pageMode === 'all'
                      ? 'bg-sky-50 border-sky-200 text-sky-700 shadow-xs'
                      : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  All Pages ({pageCount || 0})
                </button>
                <button
                  type="button"
                  onClick={() => { setPageMode('custom'); setSavedBlobUrl(null); }}
                  className={`flex-1 py-2 px-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    pageMode === 'custom'
                      ? 'bg-sky-50 border-sky-200 text-sky-700 shadow-xs'
                      : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <Settings className="w-3.5 h-3.5" />
                  Select Specific Pages
                </button>
              </div>

              {pageMode === 'custom' && pageCount && (
                <div className="space-y-3 pt-1 animate-fadeIn">
                  <PdfPagePreviewGallery
                    file={file}
                    selectedPages={rangesStringToIndices(pageRangeInput, pageCount)}
                    onChangeSelected={(selected) => {
                      setPageRangeInput(indicesToRangesString(selected));
                      setSavedBlobUrl(null);
                    }}
                    densityAnalyses={analyses}
                    mode="select"
                  />

                  <div>
                    <label className="text-xs font-semibold text-gray-700 block mb-1.5">
                      Page Range or Preset
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={pageRangeInput}
                        onChange={(e) => { setPageRangeInput(e.target.value); setSavedBlobUrl(null); }}
                        placeholder="e.g., 1, 3, 5-7 or type 'odd' or 'even'"
                        className="flex-1 bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500 font-medium placeholder-gray-400"
                      />
                    </div>
                    
                    {/* Quick Presets row */}
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      <button
                        type="button"
                        onClick={() => { setPageRangeInput('1'); setSavedBlobUrl(null); }}
                        className="px-2.5 py-1 bg-white hover:bg-gray-50 border border-gray-200 text-[10px] font-semibold text-gray-600 rounded-md transition-colors cursor-pointer"
                      >
                        First Page Only
                      </button>
                      <button
                        type="button"
                        onClick={() => { setPageRangeInput('odd'); setSavedBlobUrl(null); }}
                        className="px-2.5 py-1 bg-white hover:bg-gray-50 border border-gray-200 text-[10px] font-semibold text-gray-600 rounded-md transition-colors cursor-pointer"
                      >
                        Odds Only
                      </button>
                      <button
                        type="button"
                        onClick={() => { setPageRangeInput('even'); setSavedBlobUrl(null); }}
                        className="px-2.5 py-1 bg-white hover:bg-gray-50 border border-gray-200 text-[10px] font-semibold text-gray-600 rounded-md transition-colors cursor-pointer"
                      >
                        Evens Only
                      </button>
                      <button
                        type="button"
                        onClick={() => { setPageRangeInput(`1-${pageCount}`); setSavedBlobUrl(null); }}
                        className="px-2.5 py-1 bg-white hover:bg-gray-50 border border-gray-200 text-[10px] font-semibold text-gray-600 rounded-md transition-colors cursor-pointer"
                      >
                        Reset All Pages
                      </button>
                    </div>
                  </div>

                  {/* Parse and display pages affected */}
                  {(() => {
                    const parsed = parsePageRange(pageRangeInput, pageCount);
                    const hasInvalid = pageRangeInput.trim() !== '' && parsed.length === 0;
                    return (
                      <div className="p-3 bg-white border border-gray-100 rounded-xl text-xs">
                        {hasInvalid ? (
                          <p className="text-amber-600 font-semibold flex items-center gap-1">
                            ⚠️ Enter valid page input (e.g., 1-3, 5, 8).
                          </p>
                        ) : parsed.length > 0 ? (
                          <div>
                            <p className="text-gray-500 font-medium leading-relaxed">
                              Pages selected: <span className="font-bold text-sky-700">{parsed.map(p => p + 1).join(', ')}</span>
                            </p>
                            <p className="text-[10px] text-gray-400 mt-1">
                              Total pages targeted for background removal: <span className="font-semibold text-gray-700">{parsed.length} of {pageCount} pages</span>
                            </p>
                          </div>
                        ) : (
                          <p className="text-gray-400 italic">
                            No pages selected yet. Type standard page numbers, commas, ranges, or use quick presets above.
                          </p>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          </div>

          {!savedBlobUrl ? (
            <button
              onClick={handleRemoveBackgrounds}
              disabled={isProcessing}
              className="w-full py-3 bg-sky-600 hover:bg-sky-700 active:bg-sky-800 text-white font-semibold rounded-xl shadow-md shadow-sky-100 hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span>Clearing background layers and rewriting canvas...</span>
                </>
              ) : (
                <>
                  <Layers className="w-5 h-5" />
                  <span>Wipe Background Layers from PDF</span>
                </>
              )}
            </button>
          ) : (
            <div className="bg-emerald-50/40 p-4 rounded-xl border border-emerald-100 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 text-emerald-800 text-sm font-semibold">
                <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>Background layers successfully stripped and leveled!</span>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  onClick={downloadProcessed}
                  className="flex-1 sm:flex-none px-4 py-2 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-semibold text-xs rounded-lg shadow-sm hover:shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Optimized PDF</span>
                </button>
                <button
                  onClick={resetAll}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  Start Over
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
