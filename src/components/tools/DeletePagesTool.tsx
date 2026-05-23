import React, { useState } from 'react';
import { Upload, FileText, CheckCircle, Download, RefreshCw, Trash2 } from 'lucide-react';
import { getPDFPageCount, deletePDFPages } from '../../utils/pdfWorkers';

export default function DeletePagesTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [eliminatedPages, setEliminatedPages] = useState<number[]>([]); // 0-indexed page indices to DELETE
  const [isProcessing, setIsProcessing] = useState(false);
  const [savedBlobUrl, setSavedBlobUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    const selected = e.target.files[0];
    setError(null);
    setSavedBlobUrl(null);
    setEliminatedPages([]);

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

  const togglePageEliminated = (index: number) => {
    setSavedBlobUrl(null);
    if (eliminatedPages.includes(index)) {
      setEliminatedPages(eliminatedPages.filter(p => p !== index));
    } else {
      if (eliminatedPages.length >= (pageCount || 1) - 1) {
        setError('At least 1 page must remain in the PDF.');
        return;
      }
      setError(null);
      setEliminatedPages([...eliminatedPages, index]);
    }
  };

  const handlePrune = async () => {
    if (!file) return;
    setIsProcessing(true);
    setError(null);

    try {
      const resBytes = await deletePDFPages(file, eliminatedPages);
      const blob = new Blob([resBytes], { type: 'application/pdf' });
      setSavedBlobUrl(URL.createObjectURL(blob));
    } catch (err: any) {
      setError(err?.message || 'Error occurred while pruning PDF.');
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadPruned = () => {
    if (!savedBlobUrl || !file) return;
    const link = document.createElement('a');
    link.href = savedBlobUrl;
    const baseName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
    link.download = `${baseName}_pruned.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const resetAll = () => {
    setFile(null);
    setPageCount(null);
    setEliminatedPages([]);
    setSavedBlobUrl(null);
    setError(null);
  };

  const pagesRemainingCount = (pageCount || 0) - eliminatedPages.length;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 max-w-3xl mx-auto" id="deletepages-tool-container">
      <div className="flex items-center gap-3 border-b border-gray-100 pb-4 mb-6">
        <div className="p-3 bg-red-50 rounded-xl text-red-600">
          <Trash2 className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-900 tracking-tight" id="deletepages-tool-title">Delete PDF Pages</h2>
          <p className="text-xs text-gray-500">Remove redundant or blank pages from a PDF document visually.</p>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-xl border border-red-100 text-sm">
          {error}
        </div>
      )}

      {!file ? (
        <div className="mb-6">
          <label className="border-2 border-dashed border-gray-200 hover:border-red-400 bg-gray-50/50 hover:bg-red-50/50 transition-all rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer gap-3 text-center group">
            <input
              type="file"
              accept="application/pdf"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-xs border border-gray-100 py-2 group-hover:scale-105 transition-transform">
              <Upload className="w-5 h-5 text-gray-400 group-hover:text-red-600" />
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
              <div className="p-2 bg-red-100 rounded-lg text-red-600 shrink-0">
                <FileText className="w-4 h-4 text-red-600" />
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-semibold text-gray-800 truncate" title={file.name}>{file.name}</p>
                <p className="text-xs text-gray-400">
                  {isLoading ? 'Loading page indexes...' : `${pageCount} pages total • ${pagesRemainingCount} kept`}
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

          {pageCount && (
            <div className="space-y-6">
              <div>
                <div className="flex justify-between items-center mb-3">
                  <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                    Select pages to delete (keeps highlighted ones)
                  </h3>
                  <span className="text-xs text-red-600 bg-red-50 border border-red-100 px-2 py-0.5 rounded-full font-bold">
                    Discarding {eliminatedPages.length}
                  </span>
                </div>
                
                {/* Pages Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 max-h-96 overflow-y-auto p-4 bg-gray-50 rounded-2xl border border-gray-100">
                  {Array.from({ length: pageCount }).map((_, idx) => {
                    const isEliminated = eliminatedPages.includes(idx);
                    return (
                      <div
                        key={idx}
                        onClick={() => togglePageEliminated(idx)}
                        className={`relative flex flex-col items-center justify-between p-4 rounded-xl border cursor-pointer select-none transition-all aspect-[4/5] ${
                          isEliminated
                            ? 'bg-red-50/50 border-red-200 opacity-60'
                            : 'bg-white hover:bg-indigo-50/10 border-gray-100 hover:border-indigo-200 shadow-xs hover:shadow-sm'
                        }`}
                      >
                        {/* Status Checkbox Indicator */}
                        <div className="absolute top-2 right-2">
                          <div className={`w-4- h-4 w-4 rounded-sm border flex items-center justify-center text-[10px] font-bold ${
                            isEliminated
                              ? 'bg-red-500 border-red-600 text-white'
                              : 'bg-white border-gray-300'
                          }`}>
                            {!isEliminated && '✓'}
                          </div>
                        </div>

                        {/* Page Preview Thumbnail */}
                        <div className="flex-1 w-full flex items-center justify-center p-2">
                          <div className={`w-14 h-18 rounded border p-1 shadow-xs flex flex-col justify-between ${
                            isEliminated
                              ? 'bg-red-100/50 border-red-200 text-red-300'
                              : 'bg-gray-100 border-gray-200 text-gray-400'
                          }`}>
                            <span className="text-[8px] font-bold">PDF</span>
                            <div className="space-y-1">
                              <div className={`w-full h-[1px] ${isEliminated ? 'bg-red-200' : 'bg-gray-300'}`}></div>
                              <div className={`w-2/3 h-[1px] ${isEliminated ? 'bg-red-200' : 'bg-gray-300'}`}></div>
                            </div>
                            <span className={`text-[8px] shrink-0 text-right font-medium`}>
                              {isEliminated ? 'DEL' : 'KEEP'}
                            </span>
                          </div>
                        </div>
                        
                        <span className={`text-xs font-semibold block mt-1 ${isEliminated ? 'text-red-500 line-through' : 'text-gray-700'}`}>
                          Page {idx + 1}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {!savedBlobUrl ? (
                <button
                  onClick={handlePrune}
                  disabled={isProcessing || eliminatedPages.length === 0}
                  className="w-full py-3 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-semibold rounded-xl shadow-md shadow-red-100 hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {isProcessing ? (
                    <>
                      <RefreshCw className="w-5 h-5 animate-spin" />
                      <span>Deleting selected pages...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-5 h-5" />
                      <span>Delete Selected Pages ({eliminatedPages.length})</span>
                    </>
                  )}
                </button>
              ) : (
                <div className="bg-emerald-50/40 p-4 rounded-xl border border-emerald-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5 text-emerald-800 text-sm font-semibold">
                    <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span>Deleted {eliminatedPages.length} redundant pages successfully!</span>
                  </div>
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <button
                      onClick={downloadPruned}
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
