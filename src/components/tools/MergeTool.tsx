import React, { useState } from 'react';
import { Upload, FileText, ArrowUp, ArrowDown, Trash2, Combine, CheckCircle, Download, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { mergePDFs, getPDFPageCount } from '../../utils/pdfWorkers';

interface FileWithMeta {
  id: string;
  file: File;
  name: string;
  size: string;
  pageCount?: number;
}

export default function MergeTool() {
  const [files, setFiles] = useState<FileWithMeta[]>([]);
  const [isMerging, setIsMerging] = useState(false);
  const [outputName, setOutputName] = useState('merged_document.pdf');
  const [mergedBlobUrl, setMergedBlobUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    setError(null);
    setMergedBlobUrl(null);
    
    const newFilesList = Array.from(e.target.files) as File[];
    const updatedFiles: FileWithMeta[] = [...files];

    for (const file of newFilesList) {
      if (file.type !== 'application/pdf') {
        setError('Only PDF files are supported for merging.');
        continue;
      }
      
      const id = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
      const sizeStr = (file.size / (1024 * 1024)).toFixed(2) + ' MB';
      
      const meta: FileWithMeta = {
        id,
        file,
        name: file.name,
        size: sizeStr,
        pageCount: 1, // Default fallback
      };
      
      updatedFiles.push(meta);

      // Lazy load actual page count
      getPDFPageCount(file)
        .then((count) => {
          setFiles((prev) =>
            prev.map((f) => (f.id === id ? { ...f, pageCount: count } : f))
          );
        })
        .catch(() => {});
    }

    setFiles(updatedFiles);
    // Reset file input value so same files can be selected again
    e.target.value = '';
  };

  const moveFile = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= files.length) return;
    
    const newFiles = [...files];
    const temp = newFiles[index];
    newFiles[index] = newFiles[targetIdx];
    newFiles[targetIdx] = temp;
    
    setFiles(newFiles);
    setMergedBlobUrl(null);
  };

  const removeFile = (id: string) => {
    setFiles(files.filter(f => f.id !== id));
    setMergedBlobUrl(null);
  };

  const handleMerge = async () => {
    if (files.length < 2) {
      setError('Please add at least 2 PDF files to merge.');
      return;
    }

    setIsMerging(true);
    setError(null);
    setMergedBlobUrl(null);

    try {
      const rawFiles = files.map(f => f.file);
      const mergedBytes = await mergePDFs(rawFiles);
      
      const blob = new Blob([mergedBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setMergedBlobUrl(url);
    } catch (err: any) {
      setError(err?.message || 'Standard error occurred while merging your PDFs. Ensure files are not corrupted.');
    } finally {
      setIsMerging(false);
    }
  };

  const downloadMerged = () => {
    if (!mergedBlobUrl) return;
    const link = document.createElement('a');
    link.href = mergedBlobUrl;
    link.download = outputName.endsWith('.pdf') ? outputName : `${outputName}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const resetAll = () => {
    setFiles([]);
    setIsMerging(false);
    setOutputName('merged_document.pdf');
    setMergedBlobUrl(null);
    setError(null);
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 max-w-3xl mx-auto" id="merge-tool-container">
      <div className="flex items-center gap-3 border-b border-gray-100 pb-4 mb-6">
        <div className="p-3 bg-indigo-50 rounded-xl text-indigo-600">
          <Combine className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-900 tracking-tight" id="merge-tool-title">Merge PDF Documents</h2>
          <p className="text-xs text-gray-500">Combine multiple PDF files into one. Drag to order as desired.</p>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-xl border border-red-100 text-sm">
          {error}
        </div>
      )}

      {/* DROPZONE / ADD ZONE */}
      <div className="mb-6">
        <label className="border-2 border-dashed border-gray-200 hover:border-indigo-400 bg-gray-50/50 hover:bg-indigo-50/50 transition-all rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer gap-3 text-center group">
          <input
            type="file"
            accept="application/pdf"
            multiple
            onChange={handleFileChange}
            className="hidden"
          />
          <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-xs border border-gray-100 py-2 group-hover:scale-105 transition-transform">
            <Upload className="w-5 h-5 text-gray-400 group-hover:text-indigo-600" />
          </div>
          <div>
            <span className="text-sm font-semibold text-gray-800 block">Click to select files</span>
            <span className="text-xs text-gray-400">or drop PDF documents here</span>
          </div>
        </label>
      </div>

      {files.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">Files to Merge ({files.length})</h3>
            <button
              onClick={resetAll}
              className="text-xs text-red-500 hover:text-red-700 font-medium transition-colors"
            >
              Clear All
            </button>
          </div>

          <div className="space-y-2">
            <AnimatePresence initial={false}>
              {files.map((file, idx) => (
                <motion.div
                  key={file.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100/80 hover:border-gray-200 transition-all"
                >
                  <div className="flex items-center gap-3 overflow-hidden pr-4">
                    <div className="p-2 bg-indigo-100 rounded-lg text-indigo-600 shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="overflow-hidden">
                      <p className="text-sm font-medium text-gray-800 truncate" title={file.name}>
                        {file.name}
                      </p>
                      <p className="text-xs text-gray-400 flex items-center gap-2">
                        <span>{file.size}</span>
                        <span>•</span>
                        <span>{file.pageCount ? `${file.pageCount} ${file.pageCount === 1 ? 'page' : 'pages'}` : 'loading...'}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => moveFile(idx, 'up')}
                      disabled={idx === 0}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-30 disabled:hover:bg-transparent transition-all"
                      title="Move Up"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => moveFile(idx, 'down')}
                      disabled={idx === files.length - 1}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-30 disabled:hover:bg-transparent transition-all"
                      title="Move Down"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => removeFile(file.id)}
                      className="p-1.5 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 transition-all ml-1"
                      title="Remove"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {!mergedBlobUrl ? (
            <div className="border-t border-gray-100 pt-5 mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Output Filename</label>
                <input
                  type="text"
                  value={outputName}
                  onChange={(e) => setOutputName(e.target.value)}
                  placeholder="merged_document.pdf"
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500 text-sm font-medium text-gray-800"
                />
              </div>

              <button
                onClick={handleMerge}
                disabled={isMerging}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-semibold rounded-xl transition-all shadow-md shadow-indigo-100 hover:shadow-lg hover:shadow-indigo-100 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed"
              >
                {isMerging ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    <span>Merging documents...</span>
                  </>
                ) : (
                  <>
                    <Combine className="w-5 h-5" />
                    <span>Merge PDFs</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="border-t border-indigo-100 bg-indigo-50/40 rounded-xl p-5 mt-6 flex flex-col items-center justify-center text-center gap-3 border"
            >
              <div className="p-2 bg-indigo-100 text-indigo-600 rounded-full">
                <CheckCircle className="w-6 h-6 animate-bounce" />
              </div>
              <div>
                <h4 className="font-bold text-gray-900 text-sm">Your files were merged successfully!</h4>
                <p className="text-xs text-indigo-600/80 font-medium max-w-sm mx-auto mt-1">
                  Ready to download. This operation was completed locally in secure isolation.
                </p>
              </div>

              <div className="flex items-center gap-2 w-full max-w-sm mt-2">
                <button
                  onClick={downloadMerged}
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download PDF</span>
                </button>
                <button
                  onClick={resetAll}
                  className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium rounded-lg transition-all cursor-pointer"
                >
                  Start Over
                </button>
              </div>
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
}
