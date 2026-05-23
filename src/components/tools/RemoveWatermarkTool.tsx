import React, { useState } from 'react';
import { Upload, FileText, CheckCircle, Download, RefreshCw, Trash2, Sliders, ToggleLeft, ShieldCheck } from 'lucide-react';
import { getPDFPageCount, removeWatermarkFromPDF } from '../../utils/pdfWorkers';

const COMMON_PRESETS = ['CONFIDENTIAL', 'DRAFT', 'COPY', 'SAMPLE', 'WATERMARK', 'PROTECTED'];

export default function RemoveWatermarkTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedBlobUrl, setSavedBlobUrl] = useState<string | null>(null);

  // Settings
  const [removeAnnotations, setRemoveAnnotations] = useState(true);
  const [removeAllAnnotations, setRemoveAllAnnotations] = useState(false);
  const [customPattern, setCustomPattern] = useState('');
  const [selectedPresets, setSelectedPresets] = useState<string[]>(['CONFIDENTIAL', 'DRAFT']);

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

  const togglePreset = (preset: string) => {
    setSavedBlobUrl(null);
    if (selectedPresets.includes(preset)) {
      setSelectedPresets(selectedPresets.filter(p => p !== preset));
    } else {
      setSelectedPresets([...selectedPresets, preset]);
    }
  };

  const handleRemoveWatermarks = async () => {
    if (!file) return;
    setIsProcessing(true);
    setError(null);

    try {
      // Gather all text patterns to look for
      const textPatterns = [...selectedPresets];
      if (customPattern.trim()) {
        textPatterns.push(...customPattern.split(',').map(p => p.trim()).filter(Boolean));
      }

      const resBytes = await removeWatermarkFromPDF(file, {
        removeAnnotations,
        removeAllAnnotations,
        textPatterns,
      });

      const blob = new Blob([resBytes], { type: 'application/pdf' });
      setSavedBlobUrl(URL.createObjectURL(blob));
    } catch (err: any) {
      setError(err?.message || 'Error occurred while stripping watermarks.');
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadProcessed = () => {
    if (!savedBlobUrl || !file) return;
    const link = document.createElement('a');
    link.href = savedBlobUrl;
    const baseName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
    link.download = `${baseName}_clean.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const resetAll = () => {
    setFile(null);
    setPageCount(null);
    setSelectedPresets(['CONFIDENTIAL', 'DRAFT']);
    setCustomPattern('');
    setRemoveAnnotations(true);
    setRemoveAllAnnotations(false);
    setSavedBlobUrl(null);
    setError(null);
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 max-w-3xl mx-auto" id="remove-watermark-tool-container">
      <div className="flex items-center gap-3 border-b border-gray-100 pb-4 mb-6">
        <div className="p-3 bg-indigo-50 rounded-xl text-indigo-600">
          <Trash2 className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-900 tracking-tight" id="remove-watermark-tool-title">Remove PDF Watermarks</h2>
          <p className="text-xs text-gray-500">Scan layout layers to wipe out software text watermarks, annotation stamps, and overlay notes.</p>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-xl border border-red-100 text-sm">
          {error}
        </div>
      )}

      {!file ? (
        <div className="mb-6">
          <label className="border-2 border-dashed border-gray-200 hover:border-indigo-400 bg-gray-50/50 hover:bg-indigo-50/50 transition-all rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer gap-3 text-center group">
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
              <span className="text-xs text-gray-400">or drop PDF file here to clean</span>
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

          <div className="p-5 bg-gray-50 rounded-2xl border border-gray-100/80 space-y-5">
            <div>
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2.5">
                1. Text Patterns to Redact/Erase
              </h3>
              
              {/* Presets Grid */}
              <div className="flex flex-wrap gap-2 mb-3">
                {COMMON_PRESETS.map((preset) => {
                  const active = selectedPresets.includes(preset);
                  return (
                    <button
                      key={preset}
                      onClick={() => togglePreset(preset)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>

              {/* Custom Input */}
              <div className="space-y-1">
                <label className="text-xs text-gray-400 font-medium">Custom phrase or comma-separated list of words:</label>
                <input
                  type="text"
                  value={customPattern}
                  onChange={(e) => { setCustomPattern(e.target.value); setSavedBlobUrl(null); }}
                  placeholder="e.g. MyCompany Ltd, Proprietary, draft-v2"
                  className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500 text-sm font-medium text-gray-800"
                />
              </div>
            </div>

            <div className="border-t border-gray-100 pt-4">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
                2. Embedded Watermark Structures
              </h3>

              <div className="space-y-3">
                <label className="flex items-start gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={removeAnnotations}
                    onChange={(e) => { setRemoveAnnotations(e.target.checked); setSavedBlobUrl(null); }}
                    className="mt-0.5 rounded text-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                  <div>
                    <span className="text-sm font-semibold text-gray-800 block">Remove Watermark & Stamp Annotations</span>
                    <span className="text-xs text-gray-400">Deletes vector stamps, watermark metadata boxes, and signatures added as annotations.</span>
                  </div>
                </label>

                <label className="flex items-start gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={removeAllAnnotations}
                    onChange={(e) => { setRemoveAllAnnotations(e.target.checked); setSavedBlobUrl(null); }}
                    className="mt-0.5 rounded text-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                  <div>
                    <span className="text-sm font-semibold text-gray-800 block">Completely Strip All Interactive Elements</span>
                    <span className="text-xs text-gray-400 text-red-500">Caution: Removes all annotations including clickable links, form fields, and text comments.</span>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {!savedBlobUrl ? (
            <button
              onClick={handleRemoveWatermarks}
              disabled={isProcessing}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-semibold rounded-xl shadow-md shadow-indigo-100 hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span>Scanning stream and redacting text...</span>
                </>
              ) : (
                <>
                  <Trash2 className="w-5 h-5" />
                  <span>Wipe Selected Watermarks from PDF</span>
                </>
              )}
            </button>
          ) : (
            <div className="bg-emerald-50/40 p-4 rounded-xl border border-emerald-100 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 text-emerald-800 text-sm font-semibold">
                <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>Watermarks stripped successfully!</span>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  onClick={downloadProcessed}
                  className="flex-1 sm:flex-none px-4 py-2 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-semibold text-xs rounded-lg shadow-sm hover:shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Clean PDF</span>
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
