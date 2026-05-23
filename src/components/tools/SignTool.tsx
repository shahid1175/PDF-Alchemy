import React, { useState, useRef, useEffect } from 'react';
import { Upload, FileText, CheckCircle, Download, RefreshCw, PenTool, Type, Trash, ChevronLeft, ChevronRight } from 'lucide-react';
import { getPDFPageCount, stampSignature } from '../../utils/pdfWorkers';

export default function SignTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(0); // 0-indexed
  const [isLoading, setIsLoading] = useState(false);
  
  // Signature Drawing/Typing state
  const [sigMode, setSigMode] = useState<'draw' | 'type'>('draw');
  const [typedText, setTypedText] = useState('');
  const [signatureData, setSignatureData] = useState<string | null>(null); // PNG Base64 URL
  
  // Placement coordinates inside simulated page
  const [stampCoords, setStampCoords] = useState({ x: 200, y: 150, width: 140, height: 60 });
  const [isProcessing, setIsProcessing] = useState(false);
  const [savedBlobUrl, setSavedBlobUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);

  // Setup canvas drawing handlers
  useEffect(() => {
    if (sigMode !== 'draw' || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const getPos = (e: MouseEvent | TouchEvent) => {
      const rect = canvas.getBoundingClientRect();
      const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
      return {
        x: clientX - rect.left,
        y: clientY - rect.top,
      };
    };

    const startDraw = (e: MouseEvent | TouchEvent) => {
      isDrawingRef.current = true;
      const pos = getPos(e);
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
      e.preventDefault();
    };

    const draw = (e: MouseEvent | TouchEvent) => {
      if (!isDrawingRef.current) return;
      const pos = getPos(e);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      e.preventDefault();
    };

    const stopDraw = () => {
      if (isDrawingRef.current) {
        isDrawingRef.current = false;
        // Save state as PNG
        setSignatureData(canvas.toDataURL('image/png'));
      }
    };

    canvas.addEventListener('mousedown', startDraw);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseup', stopDraw);
    canvas.addEventListener('mouseleave', stopDraw);

    canvas.addEventListener('touchstart', startDraw, { passive: false });
    canvas.addEventListener('touchmove', draw, { passive: false });
    canvas.addEventListener('touchend', stopDraw);

    return () => {
      canvas.removeEventListener('mousedown', startDraw);
      canvas.removeEventListener('mousemove', draw);
      canvas.removeEventListener('mouseup', stopDraw);
      canvas.removeEventListener('mouseleave', stopDraw);

      canvas.removeEventListener('touchstart', startDraw);
      canvas.removeEventListener('touchmove', draw);
      canvas.removeEventListener('touchend', stopDraw);
    };
  }, [sigMode, file]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    const selected = e.target.files[0];
    setError(null);
    setSavedBlobUrl(null);

    if (selected.type !== 'application/pdf') {
      setError('Only PDF documents are supported for signing.');
      return;
    }

    setFile(selected);
    setIsLoading(true);
    setCurrentPage(0);

    try {
      const count = await getPDFPageCount(selected);
      setPageCount(count);
    } catch (err) {
      setError('Error parsing the file. Please ensure it is a healthy PDF.');
      setFile(null);
    } finally {
      setIsLoading(false);
    }

    e.target.value = '';
  };

  const clearCanvas = () => {
    if (canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setSignatureData(null);
  };

  // Generate typed signature PNG
  const createTypedSignature = () => {
    if (!typedText.trim()) return;
    
    // Create a temporary canvas
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = 300;
    tempCanvas.height = 100;
    const ctx = tempCanvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, 300, 100);
    // Draw cursive stylized layout
    ctx.font = '32px "Playfair Display", "Georgia", cursive, serif';
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(typedText, 150, 50);

    // Subtle line below signature
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.2)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(50, 80);
    ctx.lineTo(250, 80);
    ctx.stroke();

    setSignatureData(tempCanvas.toDataURL('image/png'));
  };

  const handleStamp = async () => {
    if (!file || !signatureData) return;
    setIsProcessing(true);
    setError(null);

    try {
      // PDF standard coordinate space starts at bottom-left corner.
      // Our visual editor is size bounded (e.g. simulated box 360 width x 480 height).
      // Standard A4 sizes in pdf-lib: width = ~595, height = ~842.
      // We scale stamp coordinates proportionally.
      const simulatedWidth = 360;
      const simulatedHeight = 480;
      
      const pdfWidth = 595.28; // Standard A4 base
      const pdfHeight = 841.89;

      const scaleX = pdfWidth / simulatedWidth;
      const scaleY = pdfHeight / simulatedHeight;

      // Translate coordinates. Be careful inverting Y axis:
      // In PDF, Y=0 is bottom. Visual screen top Y_screen translates to bottom PDF Y:
      // Y_pdf = pdfHeight - (Y_screen_top + height_screen) * scaleY
      const targetPdfX = stampCoords.x * scaleX;
      // Subtracting height is critical because stamp coordinates represent bottom-left of stamp image in pdf-lib
      const targetPdfY = pdfHeight - (stampCoords.y + stampCoords.height) * scaleY;
      const targetPdfWidth = stampCoords.width * scaleX;
      const targetPdfHeight = stampCoords.height * scaleY;

      const updatedBytes = await stampSignature(
        file,
        signatureData,
        currentPage,
        {
          x: targetPdfX,
          y: targetPdfY,
          width: targetPdfWidth,
          height: targetPdfHeight,
        }
      );

      const blob = new Blob([updatedBytes], { type: 'application/pdf' });
      setSavedBlobUrl(URL.createObjectURL(blob));
    } catch (err: any) {
      setError(err?.message || 'Error occurred while applying stamp signature.');
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadSigned = () => {
    if (!savedBlobUrl || !file) return;
    const link = document.createElement('a');
    link.href = savedBlobUrl;
    const baseName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
    link.download = `${baseName}_signed.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const resetAll = () => {
    setFile(null);
    setPageCount(null);
    setSignatureData(null);
    setTypedText('');
    setSavedBlobUrl(null);
    setError(null);
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 max-w-4xl mx-auto" id="sign-tool-container">
      <div className="flex items-center gap-3 border-b border-gray-100 pb-4 mb-6">
        <div className="p-3 bg-slate-50 rounded-xl text-slate-800">
          <PenTool className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-900 tracking-tight" id="sign-tool-title">Drawn Sign & Stamp</h2>
          <p className="text-xs text-gray-500">Sign PDFs by drawing or typing cursive seals, and dragging them to place.</p>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-xl border border-red-100 text-sm">
          {error}
        </div>
      )}

      {!file ? (
        <div className="mb-6">
          <label className="border-2 border-dashed border-gray-200 hover:border-slate-400 bg-gray-50/50 hover:bg-slate-50/50 transition-all rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer gap-3 text-center group">
            <input
              type="file"
              accept="application/pdf"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-xs border border-gray-100 py-2 group-hover:scale-105 transition-transform">
              <Upload className="w-5 h-5 text-gray-400 group-hover:text-slate-800" />
            </div>
            <div>
              <span className="text-sm font-semibold text-gray-800 block">Click to select PDF</span>
              <span className="text-xs text-gray-400">or drop PDF file here to begin signing</span>
            </div>
          </label>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* LEFT PART: Signatures Creator & settings */}
          <div className="md:col-span-5 space-y-6">
            <div className="flex items-center justify-between p-2 pb-0">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Configure Signature</span>
              <button
                onClick={resetAll}
                className="text-xs font-semibold text-red-500 hover:text-red-700"
              >
                Change File
              </button>
            </div>

            {/* Switch draw vs type */}
            <div className="flex gap-1.5 p-1 bg-gray-50 rounded-xl border border-gray-100">
              <button
                type="button"
                onClick={() => { setSigMode('draw'); setSignatureData(null); }}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg flex items-center justify-center gap-1 cursor-pointer transition-all ${
                  sigMode === 'draw' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <PenTool className="w-3.5 h-3.5" />
                Draw Signature
              </button>
              <button
                type="button"
                onClick={() => { setSigMode('type'); setSignatureData(null); }}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg flex items-center justify-center gap-1 cursor-pointer transition-all ${
                  sigMode === 'type' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <Type className="w-3.5 h-3.5" />
                Type Signature
              </button>
            </div>

            {sigMode === 'draw' ? (
              <div className="space-y-2">
                <div className="relative border border-gray-200 bg-gray-50/50 rounded-2xl overflow-hidden aspect-[3/1]">
                  <canvas
                    ref={canvasRef}
                    width={300}
                    height={100}
                    className="w-full h-full bg-white cursor-crosshair blockTouch select-none touch-none touch-action-none"
                  />
                  {!signatureData && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <span className="text-xs text-gray-300 font-medium tracking-tight">Hand-write your signature here</span>
                    </div>
                  )}
                </div>
                <div className="flex justify-end">
                  <button
                    onClick={clearCanvas}
                    className="text-xs font-medium text-gray-400 hover:text-red-500 flex items-center gap-1 cursor-pointer"
                  >
                    <Trash className="w-3.5 h-3.5" />
                    <span>Clear Canvas</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={typedText}
                    onChange={(e) => { setTypedText(e.target.value); setSavedBlobUrl(null); }}
                    placeholder="Type your name"
                    className="flex-1 px-3 py-2 bg-white border border-gray-200 focus:border-slate-500 rounded-xl focus:outline-none text-sm font-semibold text-gray-800"
                  />
                  <button
                    onClick={createTypedSignature}
                    disabled={!typedText.trim()}
                    className="px-4 bg-slate-800 hover:bg-slate-900 active:bg-slate-950 text-white text-xs font-semibold rounded-xl transition-colors shrink-0 disabled:opacity-40 cursor-pointer"
                  >
                    Apply text
                  </button>
                </div>
                <div className="p-4 bg-gray-50 text-gray-300 rounded-xl border border-gray-100 aspect-[3/1] flex items-center justify-center font-mono text-center text-xs overflow-hidden select-none">
                  {signatureData ? (
                    <img
                      src={signatureData}
                      alt="Cursive seal"
                      referrerPolicy="no-referrer"
                      className="max-h-12 w-auto object-contain shrink-0"
                    />
                  ) : (
                    <span>Cursive rendering placeholder</span>
                  )}
                </div>
              </div>
            )}

            {signatureData && (
              <div className="space-y-4 bg-gray-50 p-4 rounded-xl border border-gray-100">
                <span className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Adjust Placement Grid (Proportional A4)</span>
                
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-gray-400">Width ({stampCoords.width}px)</label>
                    <input
                      type="range"
                      min="60"
                      max="240"
                      value={stampCoords.width}
                      onChange={(e) => setStampCoords(prev => ({ ...prev, width: Number(e.target.value) }))}
                      className="w-full h-1 accent-indigo-600 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-gray-400">Height ({stampCoords.height}px)</label>
                    <input
                      type="range"
                      min="30"
                      max="120"
                      value={stampCoords.height}
                      onChange={(e) => setStampCoords(prev => ({ ...prev, height: Number(e.target.value) }))}
                      className="w-full h-1 accent-indigo-600 cursor-pointer"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-gray-400">Horizontal X ({stampCoords.x}px)</label>
                    <input
                      type="range"
                      min="0"
                      max={360 - stampCoords.width}
                      value={stampCoords.x}
                      onChange={(e) => setStampCoords(prev => ({ ...prev, x: Number(e.target.value) }))}
                      className="w-full h-1 accent-indigo-600 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-gray-400">Vertical Y ({stampCoords.y}px)</label>
                    <input
                      type="range"
                      min="0"
                      max={480 - stampCoords.height}
                      value={stampCoords.y}
                      onChange={(e) => setStampCoords(prev => ({ ...prev, y: Number(e.target.value) }))}
                      className="w-full h-1 accent-indigo-600 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            )}

            {!savedBlobUrl ? (
              <button
                onClick={handleStamp}
                disabled={isProcessing || !signatureData}
                className="w-full py-3 bg-slate-800 hover:bg-slate-900 active:bg-slate-950 text-white font-semibold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {isProcessing ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    <span>Stamping signature locally...</span>
                  </>
                ) : (
                  <>
                    <PenTool className="w-5 h-5" />
                    <span>Stamp and Secure PDF</span>
                  </>
                )}
              </button>
            ) : (
              <div className="bg-emerald-50/40 p-3.5 rounded-xl border border-emerald-100 flex flex-col gap-3">
                <div className="flex items-center gap-2 text-emerald-800 text-xs font-semibold">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Stamping completed! Ready for immediate download.</span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={downloadSigned}
                    className="flex-1 py-1 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download signed PDF</span>
                  </button>
                  <button
                    onClick={() => setSavedBlobUrl(null)}
                    className="px-2 py-1 bg-white hover:bg-gray-50 border border-gray-200 text-gray-600 text-[10px] font-bold rounded-lg transition-all cursor-pointer"
                  >
                    Adjust Sign
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT PART: Visual drag/position interactive page canvas mapper */}
          <div className="md:col-span-7 flex flex-col items-center">
            {pageCount && (
              <div className="space-y-4 w-full flex flex-col items-center">
                <div className="flex items-center justify-between w-full max-w-sm mt-1">
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Preview Sheet placement</span>
                  
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => { setCurrentPage(prev => Math.max(0, prev - 1)); setSavedBlobUrl(null); }}
                      disabled={currentPage === 0}
                      className="p-1 rounded bg-gray-100 text-gray-600 disabled:opacity-30 hover:bg-gray-200 transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-xs font-mono font-bold text-slate-700">Page {currentPage + 1} of {pageCount}</span>
                    <button
                      onClick={() => { setCurrentPage(prev => Math.min((pageCount || 1) - 1, prev + 1)); setSavedBlobUrl(null); }}
                      disabled={currentPage === pageCount - 1}
                      className="p-1 rounded bg-gray-100 text-gray-600 disabled:opacity-30 hover:bg-gray-200 transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Simulated page sheet */}
                <div
                  className="relative w-[360px] h-[480px] bg-slate-50 border border-slate-200 rounded-lg shadow-sm overflow-hidden select-none bg-grid-pattern group"
                  id="page-sheet-placement-preview"
                >
                  <span className="absolute top-2 left-2 text-[8px] font-bold text-slate-300 uppercase tracking-widest pointer-events-none">A4 Proportional Grid</span>

                  {/* Draw simulated layout lines */}
                  <div className="absolute top-1/4 left-8 right-8 h-2 bg-slate-200/50 rounded pointer-events-none"></div>
                  <div className="absolute top-1/3 left-8 right-24 h-2 bg-slate-200/50 rounded pointer-events-none"></div>
                  <div className="absolute top-1.5/3 left-8 right-12 h-2 bg-slate-200/50 rounded pointer-events-none font-mono"></div>
                  
                  {/* Visual Signature Box stamper */}
                  {signatureData && (
                    <div
                      className="absolute border border-dashed border-indigo-500 bg-indigo-50/20 flex items-center justify-center cursor-move transition-all"
                      style={{
                        left: `${stampCoords.x}px`,
                        top: `${stampCoords.y}px`,
                        width: `${stampCoords.width}px`,
                        height: `${stampCoords.height}px`,
                      }}
                    >
                      <img
                        src={signatureData}
                        alt="E-Sign seal"
                        referrerPolicy="no-referrer"
                        className="max-full max-h-full object-contain p-1 opacity-70 group-hover:opacity-100 pointer-events-none shrink-0"
                      />
                      <div className="absolute top-0 left-0 bg-indigo-500 text-white text-[8px] font-bold px-1 py-0.5 rounded-br uppercase select-none pointer-events-none shadow">
                        Stamp
                      </div>
                    </div>
                  )}
                </div>

                <p className="text-[11px] text-gray-400 text-center max-w-sm">
                  Drag horizontal/vertical sliders or type values to visually adjust signature coordinates before stamping onto page {currentPage + 1}.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
