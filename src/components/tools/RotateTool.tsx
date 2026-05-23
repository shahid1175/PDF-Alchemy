import React, { useState } from 'react';
import { Upload, FileText, RotateCw, CheckCircle, Download, RefreshCw } from 'lucide-react';
import { motion } from 'motion/react';
import { rotatePDFPages, getPDFPageCount } from '../../utils/pdfWorkers';

export default function RotateTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [rotations, setRotations] = useState<Map<number, number>>(new Map());
  const [isProcessing, setIsProcessing] = useState(false);
  const [savedBlobUrl, setSavedBlobUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    const selected = e.target.files[0];
    setError(null);
    setSavedBlobUrl(null);
    setRotations(new Map());

    if (selected.type !== 'application/pdf') {
      setError('Only PDF documents are supported.');
      return;
    }

    setFile(selected);
    setIsLoading(true);

    try {
      const count = await getPDFPageCount(selected);
      setPageCount(count);
    } catch (err) {
      setError('Could not read PDF. Ensure it is not password-protected.');
      setFile(null);
    } finally {
      setIsLoading(false);
    }
    
    e.target.value = '';
  };

  const rotatePage = (index: number) => {
    setSavedBlobUrl(null);
    const newRotations = new Map<number, number>(rotations);
    const current = (newRotations.get(index) as number) || 0;
    // Rotate 90 degrees clockwise
    newRotations.set(index, (current + 90) % 360);
    setRotations(newRotations);
  };

  const rotateAll = () => {
    if (!pageCount) return;
    setSavedBlobUrl(null);
    const newRotations = new Map<number, number>();
    for (let i = 0; i < pageCount; i++) {
      const current = (rotations.get(i) as number) || 0;
      newRotations.set(i, (current + 90) % 360);
    }
    setRotations(newRotations);
  };

  const handleSave = async () => {
    if (!file) return;
    setIsProcessing(true);
    setError(null);

    try {
      // Collect map details or a standard single number if all are identical or parsed
      const finalBytes = await rotatePDFPages(file, rotations);
      const blob = new Blob([finalBytes], { type: 'application/pdf' });
      setSavedBlobUrl(URL.createObjectURL(blob));
    } catch (err: any) {
      setError(err?.message || 'Error occurred while saving rotations.');
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadRotated = () => {
    if (!savedBlobUrl || !file) return;
    const link = document.createElement('a');
    link.href = savedBlobUrl;
    const baseName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
    link.download = `${baseName}_rotated.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const resetAll = () => {
    setFile(null);
    setPageCount(null);
    setRotations(new Map());
    setSavedBlobUrl(null);
    setError(null);
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 max-w-3xl mx-auto" id="rotate-tool-container">
      <div className="flex items-center gap-3 border-b border-gray-100 pb-4 mb-6">
        <div className="p-3 bg-amber-50 rounded-xl text-amber-600">
          <RotateCw className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-900 tracking-tight" id="rotate-tool-title">Rotate PDF Pages</h2>
          <p className="text-xs text-gray-500">Rotate individual pages or entire documents visually.</p>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-xl border border-red-100 text-sm">
          {error}
        </div>
      )}

      {!file ? (
        <div className="mb-6">
          <label className="border-2 border-dashed border-gray-200 hover:border-amber-400 bg-gray-50/50 hover:bg-amber-50/50 transition-all rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer gap-3 text-center group">
            <input
              type="file"
              accept="application/pdf"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-xs border border-gray-100 py-2 group-hover:scale-105 transition-transform">
              <Upload className="w-5 h-5 text-gray-400 group-hover:text-amber-600" />
            </div>
            <div>
              <span className="text-sm font-semibold text-gray-800 block">Click to select PDF</span>
              <span className="text-xs text-gray-400">or drop PDF file here</span>
            </div>
          </label>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100/80">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="p-2 bg-amber-100 rounded-lg text-amber-600">
                <FileText className="w-4 h-4 text-amber-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-800 truncate max-w-xs">{file.name}</p>
                <p className="text-xs text-gray-400">
                  {isLoading ? 'Counting...' : `${pageCount} pages total`}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={rotateAll}
                className="text-xs font-semibold px-3 py-1.5 hover:bg-amber-50 rounded-xl text-amber-600 border border-amber-100 transition-colors cursor-pointer"
              >
                Rotate All Clockwise
              </button>
              <button
                onClick={resetAll}
                className="text-xs font-semibold px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-xl transition-colors cursor-pointer"
              >
                Change File
              </button>
            </div>
          </div>

          {pageCount && (
            <div className="space-y-6">
              <div>
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
                  Click a page to rotate it 90° clockwise
                </h3>
                
                {/* Visual Page Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 max-h-96 overflow-y-auto p-2 bg-gray-50 rounded-2xl border border-gray-100">
                  {Array.from({ length: pageCount }).map((_, idx) => {
                    const rot = rotations.get(idx) || 0;
                    return (
                      <div
                        key={idx}
                        onClick={() => rotatePage(idx)}
                        className="group relative flex flex-col items-center justify-between p-4 bg-white hover:bg-amber-50/30 border border-gray-100 hover:border-amber-300 rounded-xl shadow-xs hover:shadow-sm cursor-pointer transition-all aspect-[4/5]"
                        title="Click to Rotate"
                      >
                        {/* CSS Rotation Visual representation */}
                        <div
                          className="flex-1 w-full flex items-center justify-center transition-transform duration-300"
                          style={{ transform: `rotate(${rot}deg)` }}
                        >
                          <div className="w-16 h-20 bg-gray-100 rounded border border-gray-200 flex flex-col items-center justify-between p-1 shadow-sm shrink-0">
                            <span className="text-[9px] font-bold text-gray-400">PDF</span>
                            <div className="w-full h-[2px] bg-gray-200"></div>
                            <div className="w-2/3 h-[2px] bg-gray-200"></div>
                            <RotateCw className="w-3 h-3 text-amber-500 mt-1 opacity-50 group-hover:opacity-100" />
                          </div>
                        </div>
                        
                        <div className="mt-2 text-center">
                          <span className="text-xs font-semibold text-gray-700">Page {idx + 1}</span>
                          <span className="text-[10px] text-gray-400 block mt-0.5">{rot}°</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {!savedBlobUrl ? (
                <button
                  onClick={handleSave}
                  disabled={isProcessing}
                  className="w-full py-3 bg-amber-600 hover:bg-amber-700 active:bg-amber-800 text-white font-semibold rounded-xl shadow-md shadow-amber-100 hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isProcessing ? (
                    <>
                      <RefreshCw className="w-5 h-5 animate-spin" />
                      <span>Applying Rotations...</span>
                    </>
                  ) : (
                    <>
                      <RotateCw className="w-5 h-5" />
                      <span>Apply and Save PDF</span>
                    </>
                  )}
                </button>
              ) : (
                <div className="bg-emerald-50/40 p-4 rounded-xl border border-emerald-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5 text-emerald-800 text-sm font-semibold">
                    <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span>Rotations applied to your PDF pages!</span>
                  </div>
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <button
                      onClick={downloadRotated}
                      className="flex-1 sm:flex-none px-4 py-2 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-semibold text-xs rounded-lg shadow-sm hover:shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download PDF</span>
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
      )}
    </div>
  );
}
