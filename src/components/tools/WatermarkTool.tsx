import React, { useState } from 'react';
import { Upload, FileText, CheckCircle, Download, RefreshCw, Type } from 'lucide-react';
import { getPDFPageCount, addWatermarkToPDF, WatermarkOptions } from '../../utils/pdfWorkers';

export default function WatermarkTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  const [text, setText] = useState('CONFIDENTIAL');
  const [size, setSize] = useState(60);
  const [opacity, setOpacity] = useState(30);
  const [angle, setAngle] = useState(-45);
  const [color, setColor] = useState('#ff0000');
  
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
    if (!file || !text.trim()) return;
    setIsProcessing(true);
    setError(null);

    try {
      const options: WatermarkOptions = {
        text,
        size,
        opacity,
        angle,
        color,
      };
      
      const resBytes = await addWatermarkToPDF(file, options);
      const blob = new Blob([resBytes], { type: 'application/pdf' });
      setSavedBlobUrl(URL.createObjectURL(blob));
    } catch (err: any) {
      setError(err?.message || 'Error occurred while applying watermark.');
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadWatermarked = () => {
    if (!savedBlobUrl || !file) return;
    const link = document.createElement('a');
    link.href = savedBlobUrl;
    const baseName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
    link.download = `${baseName}_watermarked.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const resetAll = () => {
    setFile(null);
    setPageCount(null);
    setText('CONFIDENTIAL');
    setSize(60);
    setOpacity(30);
    setAngle(-45);
    setColor('#ff0000');
    setSavedBlobUrl(null);
    setError(null);
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 max-w-3xl mx-auto" id="watermark-tool-container">
      <div className="flex items-center gap-3 border-b border-gray-100 pb-4 mb-6">
        <div className="p-3 bg-violet-50 rounded-xl text-violet-600">
          <Type className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-900 tracking-tight" id="watermark-tool-title">Add PDF Watermark</h2>
          <p className="text-xs text-gray-500">Overlay custom styled text watermarks on all pages securely.</p>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-xl border border-red-100 text-sm">
          {error}
        </div>
      )}

      {!file ? (
        <div className="mb-6">
          <label className="border-2 border-dashed border-gray-200 hover:border-violet-400 bg-gray-50/50 hover:bg-violet-50/50 transition-all rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer gap-3 text-center group">
            <input
              type="file"
              accept="application/pdf"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-xs border border-gray-100 py-2 group-hover:scale-105 transition-transform">
              <Upload className="w-5 h-5 text-gray-400 group-hover:text-violet-600" />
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
              <div className="p-2 bg-violet-100 rounded-lg text-violet-600 shrink-0">
                <FileText className="w-4 h-4 text-violet-600" />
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
            {/* Controls */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Watermark Text</label>
                <input
                  type="text"
                  value={text}
                  onChange={(e) => { setText(e.target.value); setSavedBlobUrl(null); }}
                  placeholder="CONFIDENTIAL"
                  className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-violet-500 text-sm font-semibold text-gray-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Size ({size}px)</label>
                  <input
                    type="range"
                    min="10"
                    max="120"
                    value={size}
                    onChange={(e) => { setSize(Number(e.target.value)); setSavedBlobUrl(null); }}
                    className="w-full accent-violet-600 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Opacity ({opacity}%)</label>
                  <input
                    type="range"
                    min="5"
                    max="100"
                    value={opacity}
                    onChange={(e) => { setOpacity(Number(e.target.value)); setSavedBlobUrl(null); }}
                    className="w-full accent-violet-600 cursor-pointer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Angle ({angle}°)</label>
                  <input
                    type="range"
                    min="-90"
                    max="90"
                    value={angle}
                    onChange={(e) => { setAngle(Number(e.target.value)); setSavedBlobUrl(null); }}
                    className="w-full accent-violet-600 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Color</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={color}
                      onChange={(e) => { setColor(e.target.value); setSavedBlobUrl(null); }}
                      className="w-8 h-8 rounded border border-gray-200 cursor-pointer outline-none shrink-0"
                    />
                    <span className="text-xs font-mono text-gray-600">{color.toUpperCase()}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Simulated Live Preview */}
            <div className="flex flex-col items-center justify-center p-4 bg-white rounded-xl border border-gray-100 aspect-video relative overflow-hidden shrink-0">
              <span className="absolute top-2 left-3 text-[9px] font-bold text-gray-300 uppercase tracking-wider">Simulated Preview</span>
              
              <div className="w-24 h-32 bg-gray-50 rounded border border-gray-200 shadow-xs relative flex flex-col justify-between p-2 select-none">
                <div className="space-y-1">
                  <div className="w-full h-1 bg-gray-200"></div>
                  <div className="w-2/3 h-1 bg-gray-200"></div>
                  <div className="w-11/12 h-1 bg-gray-200"></div>
                </div>
                
                {/* Visual rendering of customizable options */}
                <div
                  className="absolute inset-0 flex items-center justify-center font-bold pointer-events-none line-clamp-1 truncate text-center overflow-hidden"
                  style={{
                    fontSize: `${size / 5}px`,
                    opacity: opacity / 100,
                    transform: `rotate(${angle}deg)`,
                    color: color,
                  }}
                >
                  {text || 'PREVIEW'}
                </div>

                <div className="space-y-1 mt-auto">
                  <div className="w-full h-1 bg-gray-200"></div>
                  <div className="w-4/5 h-1 bg-gray-200"></div>
                </div>
              </div>
            </div>
          </div>

          {!savedBlobUrl ? (
            <button
              onClick={handleApply}
              disabled={isProcessing || !text.trim()}
              className="w-full py-3 bg-violet-600 hover:bg-violet-700 active:bg-violet-800 text-white font-semibold rounded-xl shadow-md shadow-violet-100 hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span>Applying watermark...</span>
                </>
              ) : (
                <>
                  <Type className="w-5 h-5" />
                  <span>Apply Watermark to All Pages</span>
                </>
              )}
            </button>
          ) : (
            <div className="bg-emerald-50/40 p-4 rounded-xl border border-emerald-100 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 text-emerald-800 text-sm font-semibold">
                <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>Watermark applied and ready!</span>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  onClick={downloadWatermarked}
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
