import React, { useState } from 'react';
import { CheckCircle, Download, RefreshCw, FileText, Settings, AlignLeft } from 'lucide-react';
import { textToPDF } from '../../utils/pdfWorkers';

export default function TextToPdfTool() {
  const [title, setTitle] = useState('My Formal Report');
  const [subtitle, setSubtitle] = useState('A document prepared inside PDF Alchemy');
  const [text, setText] = useState(`This is a standard template for writing reports, notes, or essays.
- You can compile your descriptions immediately into a document.
- Local sandboxed processing guarantees privacy.
- Supports standard custom wrap bounds and listing icons.

Write down whatever you want, adjust styling options to the right, and compilation is instant!`);

  const [fontSize, setFontSize] = useState(11);
  const [fontFamily, setFontFamily] = useState<'Helvetica' | 'Courier'>('Helvetica');
  const [isProcessing, setIsProcessing] = useState(false);
  const [savedBlobUrl, setSavedBlobUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCompile = async () => {
    if (!title.trim() && !text.trim()) {
      setError('Please add a title or some body text to compile.');
      return;
    }
    
    setIsProcessing(true);
    setError(null);

    try {
      const resBytes = await textToPDF(text, {
        title,
        subtitle,
        fontSize,
        fontFamily,
      });
      const blob = new Blob([resBytes], { type: 'application/pdf' });
      setSavedBlobUrl(URL.createObjectURL(blob));
    } catch (err: any) {
      setError(err?.message || 'Error occurred compiling document.');
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadCompiled = () => {
    if (!savedBlobUrl) return;
    const link = document.createElement('a');
    link.href = savedBlobUrl;
    link.download = `${title.trim().toLowerCase().replace(/\s+/g, '_') || 'document'}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const resetAll = () => {
    setTitle('My Formal Report');
    setSubtitle('A document prepared inside PDF Alchemy');
    setText('');
    setFontSize(11);
    setFontFamily('Helvetica');
    setSavedBlobUrl(null);
    setError(null);
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 max-w-4xl mx-auto" id="texttopdf-tool-container">
      <div className="flex items-center gap-3 border-b border-gray-100 pb-4 mb-6">
        <div className="p-3 bg-sky-50 rounded-xl text-sky-600">
          <FileText className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-900 tracking-tight" id="texttopdf-tool-title">Compile Notes to PDF</h2>
          <p className="text-xs text-gray-500">Draft, edit, format descriptions, and download them instantly as clean PDFs.</p>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-xl border border-red-100 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Editor (7 cols) */}
        <div className="md:col-span-8 space-y-4">
          <div className="space-y-3">
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Document Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => { setTitle(e.target.value); setSavedBlobUrl(null); }}
                placeholder="Enter document title"
                className="w-full px-4 py-2 bg-gray-50/50 border border-gray-100 focus:bg-white focus:border-sky-500 rounded-xl focus:outline-none text-base font-bold text-gray-800"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Document Subtitle / Author</label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => { setSubtitle(e.target.value); setSavedBlobUrl(null); }}
                placeholder="Prepared by Author on Date"
                className="w-full px-4 py-2 bg-gray-50/50 border border-gray-100 focus:bg-white focus:border-sky-500 rounded-xl focus:outline-none text-xs font-semibold text-gray-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Document Body Description</label>
            <textarea
              value={text}
              onChange={(e) => { setText(e.target.value); setSavedBlobUrl(null); }}
              placeholder="Type your notes here. You can make list items starting with *- or **..."
              rows={11}
              className="w-full px-4 py-3 bg-gray-50/30 border border-gray-100 focus:border-sky-500 rounded-2xl focus:outline-none text-sm font-medium text-gray-700 leading-relaxed font-sans placeholder-gray-300"
            />
          </div>
        </div>

        {/* Configurations Settings Box (4 cols) */}
        <div className="md:col-span-4 space-y-4">
          <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 space-y-4">
            <div className="flex items-center gap-1.5 border-b border-gray-100 pb-2 text-gray-800 font-bold text-xs uppercase tracking-wider">
              <Settings className="w-4 h-4 text-gray-400" />
              <span>Compilation Settings</span>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Font Family Typography</label>
              <div className="flex gap-2">
                {(['Helvetica', 'Courier'] as const).map((fam) => (
                  <button
                    key={fam}
                    onClick={() => { setFontFamily(fam); setSavedBlobUrl(null); }}
                    className={`flex-1 py-1 px-3 rounded-lg border text-xs font-semibold cursor-pointer transition-all ${
                      fontFamily === fam
                        ? 'bg-sky-600 border-sky-600 text-white shadow-sm'
                        : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {fam}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Font Size ({fontSize}px)</label>
              <input
                type="range"
                min="8"
                max="24"
                value={fontSize}
                onChange={(e) => { setFontSize(Number(e.target.value)); setSavedBlobUrl(null); }}
                className="w-full accent-sky-600 cursor-pointer"
              />
            </div>

            <div className="text-[10px] text-gray-400 p-2.5 bg-white rounded-lg border border-gray-100 space-y-1">
              <span className="font-bold text-gray-500 block">Pro-Tip Formatting:</span>
              <p>Type "*" or "-" at the start of any line to make it render with an elegant indented bullet point.</p>
            </div>
          </div>

          {!savedBlobUrl ? (
            <button
              onClick={handleCompile}
              disabled={isProcessing}
              className="w-full py-3 bg-sky-600 hover:bg-sky-700 active:bg-sky-800 text-white font-semibold rounded-xl shadow-md shadow-sky-100 hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span>Compiling PDF document...</span>
                </>
              ) : (
                <>
                  <AlignLeft className="w-5 h-5" />
                  <span>Compile PDF Document</span>
                </>
              )}
            </button>
          ) : (
            <div className="bg-emerald-50/40 p-4 rounded-xl border border-emerald-100 flex flex-col gap-3">
              <div className="flex items-center gap-2 text-emerald-800 text-xs font-semibold">
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Compiler reports success!</span>
              </div>
              
              <div className="flex gap-2">
                <button
                  onClick={downloadCompiled}
                  className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-sm hover:shadow-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
                <button
                  onClick={resetAll}
                  className="px-2.5 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-medium rounded-lg transition-colors cursor-pointer"
                >
                  Clear All
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
