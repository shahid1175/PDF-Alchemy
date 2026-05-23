import React, { useState } from 'react';
import { Upload, FileText, Split, CheckCircle, Download, RefreshCw, Layers } from 'lucide-react';
import { motion } from 'motion/react';
import { getPDFPageCount, splitPDFByRanges } from '../../utils/pdfWorkers';
import PdfPagePreviewGallery from './PdfPagePreviewGallery';

interface SplitResult {
  name: string;
  blobUrl: string;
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
  const normalized = rangesStr.replace(/\s+/g, '');
  if (!normalized) return result;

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

export default function SplitTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [isLoadingMeta, setIsLoadingMeta] = useState(false);
  const [ranges, setRanges] = useState('');
  const [isSplitting, setIsSplitting] = useState(false);
  const [results, setResults] = useState<SplitResult[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    const selected = e.target.files[0];
    setError(null);
    setResults([]);
    
    if (selected.type !== 'application/pdf') {
      setError('Only PDF documents are supported.');
      return;
    }

    setFile(selected);
    setIsLoadingMeta(true);
    setPageCount(null);

    // Default suggested range
    setRanges('1');

    try {
      const count = await getPDFPageCount(selected);
      setPageCount(count);
      if (count > 1) {
        setRanges(`1-${Math.ceil(count / 2)}, ${Math.ceil(count / 2) + 1}-${count}`);
      }
    } catch (err: any) {
      setError('Could not read PDF info. Ensure the file is not password-protected.');
      setFile(null);
    } finally {
      setIsLoadingMeta(false);
    }
    
    e.target.value = '';
  };

  const handleSplit = async () => {
    if (!file || !ranges) return;
    setIsSplitting(true);
    setError(null);
    setResults([]);

    try {
      const splitOutputs = await splitPDFByRanges(file, ranges);
      if (splitOutputs.length === 0) {
        throw new Error('No pages were generated. Double check your range format.');
      }

      const formattedResults = splitOutputs.map((out) => {
        const blob = new Blob([out.bytes], { type: 'application/pdf' });
        return {
          name: out.name,
          blobUrl: URL.createObjectURL(blob),
        };
      });

      setResults(formattedResults);
    } catch (err: any) {
      setError(err?.message || 'Failed to split PDF. Please check that ranges (e.g. 1-3, 5) match your document.');
    } finally {
      setIsSplitting(false);
    }
  };

  const downloadFile = (res: SplitResult) => {
    const link = document.createElement('a');
    link.href = res.blobUrl;
    link.download = res.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const resetAll = () => {
    setFile(null);
    setPageCount(null);
    setRanges('');
    setResults([]);
    setError(null);
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 max-w-3xl mx-auto" id="split-tool-container">
      <div className="flex items-center gap-3 border-b border-gray-100 pb-4 mb-6">
        <div className="p-3 bg-rose-50 rounded-xl text-rose-600">
          <Split className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-900 tracking-tight" id="split-tool-title">Split PDF Pages</h2>
          <p className="text-xs text-gray-500">Extract specific page ranges into brand new PDF files.</p>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-xl border border-red-100 text-sm">
          {error}
        </div>
      )}

      {!file ? (
        <div className="mb-6">
          <label className="border-2 border-dashed border-gray-200 hover:border-rose-400 bg-gray-50/50 hover:bg-rose-50/50 transition-all rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer gap-3 text-center group">
            <input
              type="file"
              accept="application/pdf"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-xs border border-gray-100 py-2 group-hover:scale-105 transition-transform">
              <Upload className="w-5 h-5 text-gray-400 group-hover:text-rose-600" />
            </div>
            <div>
              <span className="text-sm font-semibold text-gray-800 block">Click to select PDF</span>
              <span className="text-xs text-gray-400">or drop PDF file here</span>
            </div>
          </label>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-100/80">
            <div className="p-2 bg-rose-100 rounded-lg text-rose-600">
              <FileText className="w-4 h-4" />
            </div>
            <div className="flex-1 overflow-hidden pr-2">
              <p className="text-sm font-semibold text-gray-800 truncate">{file.name}</p>
              <p className="text-xs text-gray-400">
                {(file.size / (1024 * 1024)).toFixed(2)} MB • {isLoadingMeta ? 'counting pages...' : `${pageCount} pages`}
              </p>
            </div>
            <button
              onClick={resetAll}
              className="text-xs text-gray-400 hover:text-red-500 font-semibold px-2 py-1 hover:bg-red-50 rounded-lg transition-all cursor-pointer"
            >
              Change File
            </button>
          </div>

          {pageCount && (
            <div className="bg-gray-50/40 rounded-xl p-4 border border-gray-100 space-y-4">
              <PdfPagePreviewGallery
                file={file}
                selectedPages={rangesStringToIndices(ranges, pageCount)}
                onChangeSelected={(selected) => {
                  setRanges(indicesToRangesString(selected));
                }}
                mode="select"
              />

              <div>
                <div className="flex items-center justify-between mb-2 mt-4">
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Define Split Ranges</label>
                  <span className="text-[10px] font-medium text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-100">
                    Total: {pageCount} Pages Available
                  </span>
                </div>
                <input
                  type="text"
                  value={ranges}
                  onChange={(e) => setRanges(e.target.value)}
                  placeholder="e.g. 1-2, 3, 4-5"
                  className="w-full px-4 py-2 bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-rose-500 text-sm font-medium text-gray-800"
                />
              </div>

              <div className="text-xs text-gray-400 space-y-1 bg-white p-3 rounded-lg border border-gray-100">
                <span className="font-semibold text-gray-500 block">Examples for your file:</span>
                <ul className="list-disc pl-5 space-y-0.5">
                  <li className="font-mono text-[10.5px]">"1-{pageCount}" : Outputs the entire file as 1 part</li>
                  {pageCount > 1 && (
                    <li className="font-mono text-[10.5px]">"1, {pageCount}" : Extracts page 1 and page {pageCount} into 2 separate parts</li>
                  )}
                  {pageCount >= 3 && (
                    <li className="font-mono text-[10.5px]">"1-2, 3-{Math.min(pageCount, 5)}" : Extracts page ranges into 2 separate parts</li>
                  )}
                </ul>
              </div>

              {results.length === 0 && (
                <button
                  onClick={handleSplit}
                  disabled={isSplitting || !ranges.trim()}
                  className="w-full py-3 bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white font-semibold rounded-xl transition-all shadow-md shadow-rose-100 hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
                >
                  {isSplitting ? (
                    <>
                      <RefreshCw className="w-5 h-5 animate-spin" />
                      <span>Splitting document...</span>
                    </>
                  ) : (
                    <>
                      <Layers className="w-5 h-5" />
                      <span>Execute Split</span>
                    </>
                  )}
                </button>
              )}
            </div>
          )}

          {results.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-emerald-50/40 rounded-xl p-5 border border-emerald-100 space-y-4"
            >
              <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>Success! Split into {results.length} segment{results.length === 1 ? '' : 's'}.</span>
              </div>

              <div className="space-y-2">
                {results.map((res, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-3 bg-white border border-gray-100 rounded-xl shadow-xs"
                  >
                    <div className="flex items-center gap-2 overflow-hidden pr-3">
                      <FileText className="w-4 h-4 text-emerald-600 shrink-0" />
                      <p className="text-xs font-semibold text-gray-700 truncate" title={res.name}>
                        {res.name}
                      </p>
                    </div>
                    <button
                      onClick={() => downloadFile(res)}
                      className="text-xs bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1 shrink-0 transition-colors shadow-sm cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </button>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-emerald-100 flex items-center justify-end">
                <button
                  onClick={resetAll}
                  className="px-4 py-2 bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  Start Over / Select Another
                </button>
              </div>
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
}
