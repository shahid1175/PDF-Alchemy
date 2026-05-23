import React, { useState } from 'react';
import { Upload, FileText, CheckCircle, Download, RefreshCw, Hash } from 'lucide-react';
import { getPDFPageCount, addPageNumbersToPDF } from '../../utils/pdfWorkers';

export default function PageNumberTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [style, setStyle] = useState<'bottom-center' | 'bottom-right' | 'top-right'>('bottom-center');
  const [startNumber, setStartNumber] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [savedBlobUrl, setSavedBlobUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    const selected = e.target.files[0];
    setError(null);
    setSavedBlobUrl(null);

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
      setError('Could not read PDF. Ensure it is not encrypted.');
      setFile(null);
    } finally {
      setIsLoading(false);
    }
    
    e.target.value = '';
  };

  const handleApply = async () => {
    if (!file) return;
    setIsProcessing(true);
    setError(null);

    try {
      const resBytes = await addPageNumbersToPDF(file, style, startNumber);
      const blob = new Blob([resBytes], { type: 'application/pdf' });
      setSavedBlobUrl(URL.createObjectURL(blob));
    } catch (err: any) {
      setError(err?.message || 'Error occurred while applying page numbers.');
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadNumbered = () => {
    if (!savedBlobUrl || !file) return;
    const link = document.createElement('a');
    link.href = savedBlobUrl;
    const baseName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
    link.download = `${baseName}_numbered.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const resetAll = () => {
    setFile(null);
    setPageCount(null);
    setStyle('bottom-center');
    setStartNumber(1);
    setSavedBlobUrl(null);
    setError(null);
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 max-w-3xl mx-auto" id="pagenumber-tool-container">
      <div className="flex items-center gap-3 border-b border-gray-100 pb-4 mb-6">
        <div className="p-3 bg-teal-50 rounded-xl text-teal-600">
          <Hash className="w-6 h-6 animate-pulse" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-900 tracking-tight" id="pagenumber-tool-title">Add Page Numbers</h2>
          <p className="text-xs text-gray-500">Insert customizable page numbers in headers or footers with ease.</p>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-xl border border-red-100 text-sm">
          {error}
        </div>
      )}

      {!file ? (
        <div className="mb-6">
          <label className="border-2 border-dashed border-gray-200 hover:border-teal-400 bg-gray-50/50 hover:bg-teal-50/50 transition-all rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer gap-3 text-center group">
            <input
              type="file"
              accept="application/pdf"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-xs border border-gray-100 py-2 group-hover:scale-105 transition-transform">
              <Upload className="w-5 h-5 text-gray-400 group-hover:text-teal-600" />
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
            <div className="flex items-center gap-3 overflow-hidden pr-3">
              <div className="p-2 bg-teal-100 rounded-lg text-teal-600 shrink-0">
                <FileText className="w-4 h-4 text-teal-600" />
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-semibold text-gray-800 truncate" title={file.name}>{file.name}</p>
                <p className="text-xs text-gray-400">
                  {isLoading ? 'Counting...' : `${pageCount} pages total`}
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4 bg-gray-50 rounded-2xl border border-gray-100">
            {/* Options Panel */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Number Attachment Placement</label>
                <div className="space-y-2">
                  <label className="flex items-center gap-3 p-3 bg-white hover:bg-teal-50/30 rounded-xl border border-gray-100 cursor-pointer transition-all">
                    <input
                      type="radio"
                      name="numberStyle"
                      checked={style === 'bottom-center'}
                      onChange={() => { setStyle('bottom-center'); setSavedBlobUrl(null); }}
                      className="accent-teal-600"
                    />
                    <div className="text-xs">
                      <span className="font-semibold text-gray-800 block">Bottom Center (Recommended)</span>
                      <span className="text-gray-400">Perfect footer centered numbering</span>
                    </div>
                  </label>
                  <label className="flex items-center gap-3 p-3 bg-white hover:bg-teal-50/30 rounded-xl border border-gray-100 cursor-pointer transition-all">
                    <input
                      type="radio"
                      name="numberStyle"
                      checked={style === 'bottom-right'}
                      onChange={() => { setStyle('bottom-right'); setSavedBlobUrl(null); }}
                      className="accent-teal-600"
                    />
                    <div className="text-xs">
                      <span className="font-semibold text-gray-800 block">Bottom Right</span>
                      <span className="text-gray-400">Standard lower corner numbering</span>
                    </div>
                  </label>
                  <label className="flex items-center gap-3 p-3 bg-white hover:bg-teal-50/30 rounded-xl border border-gray-100 cursor-pointer transition-all">
                    <input
                      type="radio"
                      name="numberStyle"
                      checked={style === 'top-right'}
                      onChange={() => { setStyle('top-right'); setSavedBlobUrl(null); }}
                      className="accent-teal-600"
                    />
                    <div className="text-xs">
                      <span className="font-semibold text-gray-800 block">Top Right (Header)</span>
                      <span className="text-gray-400">Standard upper corner header index</span>
                    </div>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Start Numbering From</label>
                <input
                  type="number"
                  min="0"
                  value={startNumber}
                  onChange={(e) => { setStartNumber(Math.max(0, Number(e.target.value))); setSavedBlobUrl(null); }}
                  className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-teal-500 text-sm font-semibold text-gray-800"
                />
              </div>
            </div>

            {/* Layout representation */}
            <div className="flex flex-col items-center justify-center p-4 bg-white rounded-xl border border-gray-100 aspect-video relative">
              <span className="absolute top-2 left-3 text-[9px] font-bold text-gray-300 uppercase tracking-wider">Placement Indicator</span>
              
              <div className="w-24 h-32 bg-gray-50 rounded border border-gray-200 shadow-xs relative p-2 flex flex-col justify-between select-none">
                {/* Placement Dot Indicator */}
                {style === 'top-right' && (
                  <div className="absolute top-1 right-2 text-[7px] font-mono text-teal-600 bg-teal-100 px-1 rounded font-bold animate-ping">
                    Page 1
                  </div>
                )}
                
                <div className="space-y-1">
                  <div className="w-full h-1 bg-gray-200"></div>
                  <div className="w-2/3 h-1 bg-gray-200"></div>
                </div>

                <div className="space-y-1 my-auto">
                  <div className="w-11/12 h-1 bg-gray-100"></div>
                  <div className="w-10/12 h-1 bg-gray-100"></div>
                </div>

                <div className="flex justify-between items-center mt-auto">
                  {style === 'bottom-center' ? (
                    <div className="mx-auto text-[7px] font-mono text-teal-600 bg-teal-100 px-1 rounded font-bold animate-pulse">
                      Page 1
                    </div>
                  ) : style === 'bottom-right' ? (
                    <div className="ml-auto text-[7px] font-mono text-teal-600 bg-teal-100 px-1 rounded font-bold animate-ping">
                      Page 1
                    </div>
                  ) : (
                    <div className="w-4 h-1 bg-gray-200"></div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {!savedBlobUrl ? (
            <button
              onClick={handleApply}
              disabled={isProcessing}
              className="w-full py-3 bg-teal-600 hover:bg-teal-700 active:bg-teal-800 text-white font-semibold rounded-xl shadow-md shadow-teal-100 hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span>Overlaying page numbers...</span>
                </>
              ) : (
                <>
                  <Hash className="w-5 h-5" />
                  <span>Apply Page Numbers</span>
                </>
              )}
            </button>
          ) : (
            <div className="bg-emerald-50/40 p-4 rounded-xl border border-emerald-100 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 text-emerald-800 text-sm font-semibold">
                <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>Page counts compiled successfully!</span>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  onClick={downloadNumbered}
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
  );
}
