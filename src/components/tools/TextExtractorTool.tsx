import React, { useState } from 'react';
import { Upload, FileText, CheckCircle, Download, RefreshCw, FileWarning, Eye, FileOutput } from 'lucide-react';
import { extractTextFromPDF, getPDFPageCount } from '../../utils/pdfWorkers';

export default function TextExtractorTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [extractedText, setExtractedText] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    const selected = e.target.files[0];
    setError(null);
    setExtractedText(null);

    if (selected.type !== 'application/pdf') {
      setError('Only PDF documents are supported for text extraction.');
      return;
    }

    setFile(selected);
    setIsLoading(true);

    try {
      const count = await getPDFPageCount(selected);
      setPageCount(count);
    } catch (err) {
      setError('Could not inspect PDF metadata. Ensure it is not encrypted.');
      setFile(null);
    } finally {
      setIsLoading(false);
    }
    
    e.target.value = '';
  };

  const handleExtract = async () => {
    if (!file) return;
    setIsProcessing(true);
    setError(null);

    try {
      const text = await extractTextFromPDF(file);
      setExtractedText(text);
    } catch (err: any) {
      setError(err?.message || 'Error occurred during text extraction.');
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadTextFile = () => {
    if (!extractedText || !file) return;
    const blob = new Blob([extractedText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const baseName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
    link.download = `${baseName}_extracted_text.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const copyToClipboard = () => {
    if (!extractedText) return;
    navigator.clipboard.writeText(extractedText);
    alert('Extracted text successfully copied to your clipboard!');
  };

  const resetAll = () => {
    setFile(null);
    setPageCount(null);
    setExtractedText(null);
    setError(null);
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 max-w-3xl mx-auto" id="text-extractor-tool-container">
      <div className="flex items-center gap-3 border-b border-gray-100 pb-4 mb-6">
        <div className="p-3 bg-indigo-50 rounded-xl text-indigo-600">
          <FileOutput className="w-6 h-6 animate-pulse" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-900 tracking-tight" id="text-extractor-tool-title">PDF Text Extractor</h2>
          <p className="text-xs text-gray-500">Scan metadata and read embedded postscript textual descriptions safely.</p>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-xl border border-red-100 text-sm">
          {error}
        </div>
      )}

      {!file ? (
        <div className="mb-6">
          <label className="border-2 border-dashed border-gray-200 hover:border-indigo-400 bg-gray-50/50 hover:bg-slate-50/50 transition-all rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer gap-3 text-center group">
            <input
              type="file"
              accept="application/pdf"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-xs border border-gray-100 py-2 group-hover:scale-105 transition-transform">
              <Upload className="w-5 h-5 text-gray-400 group-hover:text-indigo-600" />
            </div>
            <div>
              <span className="text-sm font-semibold text-gray-800 block">Click to select PDF</span>
              <span className="text-xs text-gray-400">or drop PDF file here to extract content</span>
            </div>
          </label>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100/80">
            <div className="flex items-center gap-3 overflow-hidden pr-3">
              <div className="p-2 bg-indigo-100 rounded-lg text-indigo-600 shrink-0">
                <FileText className="w-4 h-4 text-indigo-600" />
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

          {!extractedText ? (
            <div className="space-y-4">
              <div className="flex gap-2 text-xs text-slate-500 bg-indigo-50/30 border border-indigo-100 p-3.5 rounded-xl">
                <FileWarning className="w-4.5 h-4.5 text-indigo-600 shrink-0 mt-0.5" />
                <p>
                  <strong>Metadata Reader:</strong> Scan layout strings, document attributes (Title, Author, Creator), and decode embedded raw character streams locally. Text parsing occurs in pure sandboxed JavaScript.
                </p>
              </div>

              <button
                onClick={handleExtract}
                disabled={isProcessing}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-semibold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
              >
                {isProcessing ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    <span>Analyzing document stream...</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-5 h-5" />
                    <span>Run Data Text Extraction</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Extracted Text Preview</span>
                
                <div className="flex gap-2">
                  <button
                    onClick={copyToClipboard}
                    className="text-xs font-semibold px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 transition-colors cursor-pointer"
                  >
                    Copy Clean Text
                  </button>
                  <button
                    onClick={downloadTextFile}
                    className="text-xs font-semibold px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors shadow-sm cursor-pointer"
                  >
                    Save as .TXT Report
                  </button>
                </div>
              </div>

              <div className="p-4 bg-gray-50 border border-gray-100 rounded-2xl max-h-80 overflow-y-auto">
                <pre className="text-xs text-gray-700 font-mono whitespace-pre-wrap leading-relaxed select-text">
                  {extractedText}
                </pre>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
