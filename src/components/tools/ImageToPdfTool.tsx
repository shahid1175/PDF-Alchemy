import React, { useState } from 'react';
import { Upload, Image, ArrowUp, ArrowDown, Trash2, CheckCircle, Download, RefreshCw, FileImage } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { imagesToPDF } from '../../utils/pdfWorkers';

interface ImageItem {
  id: string;
  file: File;
  name: string;
  size: string;
  previewUrl: string;
}

export default function ImageToPdfTool() {
  const [images, setImages] = useState<ImageItem[]>([]);
  const [margin, setMargin] = useState(20);
  const [pageSize, setPageSize] = useState<'A4' | 'letter' | 'fit'>('A4');
  const [isProcessing, setIsProcessing] = useState(false);
  const [savedBlobUrl, setSavedBlobUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    setError(null);
    setSavedBlobUrl(null);

    const fileList = Array.from(e.target.files) as File[];
    const updatedImages = [...images];

    for (const file of fileList) {
      if (!file.type.startsWith('image/')) {
        setError('Ensure only PNG or JPG images are selected.');
        continue;
      }

      const id = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
      const sizeStr = (file.size / 1024).toFixed(0) + ' KB';
      
      updatedImages.push({
        id,
        file,
        name: file.name,
        size: sizeStr,
        previewUrl: URL.createObjectURL(file),
      });
    }

    setImages(updatedImages);
    e.target.value = ''; // Reset input
  };

  const moveImage = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= images.length) return;

    const newList = [...images];
    const temp = newList[index];
    newList[index] = newList[targetIdx];
    newList[targetIdx] = temp;

    setImages(newList);
    setSavedBlobUrl(null);
  };

  const removeImage = (id: string, url: string) => {
    URL.revokeObjectURL(url);
    setImages(images.filter(img => img.id !== id));
    setSavedBlobUrl(null);
  };

  const handleCompile = async () => {
    if (images.length === 0) return;
    setIsProcessing(true);
    setError(null);

    try {
      const rawFiles = images.map((img) => img.file);
      const pdfBytes = await imagesToPDF(rawFiles, { margin, pageSize });
      
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      setSavedBlobUrl(URL.createObjectURL(blob));
    } catch (err: any) {
      setError(err?.message || 'Error compiling images to PDF. Try simple JPG/PNG files.');
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadCompiled = () => {
    if (!savedBlobUrl) return;
    const link = document.createElement('a');
    link.href = savedBlobUrl;
    link.download = 'images_converted.pdf';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const resetAll = () => {
    images.forEach(img => URL.revokeObjectURL(img.previewUrl));
    setImages([]);
    setMargin(20);
    setPageSize('A4');
    setSavedBlobUrl(null);
    setError(null);
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 max-w-3xl mx-auto" id="imagetopdf-tool-container">
      <div className="flex items-center gap-3 border-b border-gray-100 pb-4 mb-6">
        <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600">
          <Image className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-900 tracking-tight" id="imagetopdf-tool-title">Image to PDF Convertor</h2>
          <p className="text-xs text-gray-500">Convert JPG and PNG images into professionally structured PDFs in seconds.</p>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-xl border border-red-100 text-sm">
          {error}
        </div>
      )}

      {/* DROPZONE */}
      <div className="mb-6">
        <label className="border-2 border-dashed border-gray-200 hover:border-emerald-400 bg-gray-50/50 hover:bg-emerald-50/50 transition-all rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer gap-3 text-center group">
          <input
            type="file"
            accept="image/png, image/jpeg, image/jpg"
            multiple
            onChange={handleImageChange}
            className="hidden"
          />
          <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-xs border border-gray-100 py-2 group-hover:scale-105 transition-transform">
            <Upload className="w-5 h-5 text-gray-400 group-hover:text-emerald-600" />
          </div>
          <div>
            <span className="text-sm font-semibold text-gray-800 block">Click to select images</span>
            <span className="text-xs text-gray-400">supports JPEG, JPG, PNG models</span>
          </div>
        </label>
      </div>

      {images.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">Reorder Images ({images.length})</h3>
            <button
              onClick={resetAll}
              className="text-xs text-red-500 hover:text-red-700 font-medium transition-colors cursor-pointer"
            >
              Clear All Images
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-gray-50/50 p-4 rounded-xl border border-gray-100 max-h-96 overflow-y-auto">
            <AnimatePresence initial={false}>
              {images.map((img, idx) => (
                <motion.div
                  key={img.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="flex flex-col justify-between p-3 bg-white border border-gray-100 rounded-xl shadow-xs group/item hover:border-emerald-200 hover:shadow-sm"
                >
                  <div className="w-full aspect-square bg-gray-50 rounded-lg overflow-hidden border border-gray-100 relative group-hover/item:scale-[1.02] transition-transform">
                    <img
                      src={img.previewUrl}
                      alt={img.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover select-none"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/item:opacity-100 transition-opacity flex items-center justify-center gap-1.5 p-2">
                      <button
                        onClick={() => moveImage(idx, 'up')}
                        disabled={idx === 0}
                        className="bg-white hover:bg-emerald-50 text-gray-700 disabled:opacity-30 p-1 rounded-md transition-colors shadow"
                        title="Move Left"
                      >
                        <ArrowUp className="w-3.5 h-3.5 -rotate-90" />
                      </button>
                      <button
                        onClick={() => moveImage(idx, 'down')}
                        disabled={idx === images.length - 1}
                        className="bg-white hover:bg-emerald-50 text-gray-700 disabled:opacity-30 p-1 rounded-md transition-colors shadow"
                        title="Move Right"
                      >
                        <ArrowDown className="w-3.5 h-3.5 -rotate-90" />
                      </button>
                      <button
                        onClick={() => removeImage(img.id, img.previewUrl)}
                        className="bg-red-500 hover:bg-red-600 text-white p-1 rounded-md transition-colors shadow ml-1"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  
                  <div className="mt-2 text-center overflow-hidden">
                    <p className="text-xs font-semibold text-gray-700 truncate" title={img.name}>
                      {img.name}
                    </p>
                    <span className="text-[10px] font-mono text-gray-400 block mt-0.5">{img.size}</span>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-xl border border-gray-100">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Page Layout Sheet</label>
              <div className="flex gap-2">
                {(['A4', 'letter', 'fit'] as const).map((sz) => (
                  <button
                    key={sz}
                    onClick={() => { setPageSize(sz); setSavedBlobUrl(null); }}
                    className={`flex-1 py-1 px-3 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                      pageSize === sz
                        ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                        : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {sz === 'fit' ? 'Fit Image Size' : sz}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Margin Width ({margin}px)</label>
              <input
                type="range"
                min="0"
                max="80"
                value={margin}
                onChange={(e) => { setMargin(Number(e.target.value)); setSavedBlobUrl(null); }}
                className="w-full accent-emerald-600 cursor-pointer"
              />
            </div>
          </div>

          {!savedBlobUrl ? (
            <button
              onClick={handleCompile}
              disabled={isProcessing}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-semibold rounded-xl shadow-md shadow-emerald-100 hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span>Converting images to PDF...</span>
                </>
              ) : (
                <>
                  <FileImage className="w-5 h-5" />
                  <span>Convert Images to PDF</span>
                </>
              )}
            </button>
          ) : (
            <div className="bg-emerald-50/40 p-4 rounded-xl border border-emerald-100 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 text-emerald-800 text-sm font-semibold">
                <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>Converted {images.length} images into clean PDF sheets!</span>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  onClick={downloadCompiled}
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
