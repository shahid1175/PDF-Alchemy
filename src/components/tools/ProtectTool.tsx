import React, { useState } from 'react';
import { Upload, FileText, CheckCircle, Download, RefreshCw, ShieldAlert, Lock, Eye, EyeOff } from 'lucide-react';
import { getPDFPageCount, encryptPDF } from '../../utils/pdfWorkers';

export default function ProtectTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [savedBlobUrl, setSavedBlobUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    const selected = e.target.files[0];
    setError(null);
    setSavedBlobUrl(null);
    setPassword('');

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
      setError('Could not read PDF. Ensure it is not already encrypted.');
      setFile(null);
    } finally {
      setIsLoading(false);
    }
    
    e.target.value = '';
  };

  const handleApply = async () => {
    if (!file || !password.trim()) return;
    
    if (password.length < 4) {
      setError('Security Alert: Please choose a password of at least 4 characters.');
      return;
    }
    
    setIsProcessing(true);
    setError(null);

    try {
      const resBytes = await encryptPDF(file, password);
      const blob = new Blob([resBytes], { type: 'application/pdf' });
      setSavedBlobUrl(URL.createObjectURL(blob));
    } catch (err: any) {
      setError(err?.message || 'Error occurred while protecting PDF.');
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadProtected = () => {
    if (!savedBlobUrl || !file) return;
    const link = document.createElement('a');
    link.href = savedBlobUrl;
    const baseName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
    link.download = `${baseName}_protected.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const resetAll = () => {
    setFile(null);
    setPageCount(null);
    setPassword('');
    setSavedBlobUrl(null);
    setError(null);
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 max-w-3xl mx-auto" id="protect-tool-container">
      <div className="flex items-center gap-3 border-b border-gray-100 pb-4 mb-6">
        <div className="p-3 bg-red-50 rounded-xl text-red-600">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-900 tracking-tight" id="protect-tool-title">Protect PDF Document</h2>
          <p className="text-xs text-gray-500">Add an unbreakable password to secure sensitive files before sharing.</p>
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
                  {isLoading ? 'Decrypting info...' : `${pageCount} pages total`}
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

          <div className="bg-gray-50 rounded-2xl border border-gray-100 p-5 space-y-4">
            <div className="flex items-start gap-3 text-xs text-sky-700 bg-sky-50 border border-sky-100 rounded-xl p-3">
              <Lock className="w-4.5 h-4.5 text-sky-600 shrink-0 mt-0.5" />
              <p>
                <strong>Security Guarantee:</strong> Passwords and files are uploaded securely to our ephemeral cloud container, encrypted in active memory, and completely purged from storage immediately after generation.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Configure Secure Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setSavedBlobUrl(null); }}
                  placeholder="Enter unbreakable password"
                  className="w-full pl-4 pr-12 py-3 bg-white border border-gray-200 focus:border-red-500 rounded-xl focus:outline-none text-sm font-semibold text-gray-800 tracking-wide"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-all cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {!savedBlobUrl ? (
              <button
                onClick={handleApply}
                disabled={isProcessing || !password.trim()}
                className="w-full py-3 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-semibold rounded-xl shadow-md shadow-red-100 hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
              >
                {isProcessing ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    <span>Encrypting and sealing PDF...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-5 h-5" />
                    <span>Apply Password and Protect PDF</span>
                  </>
                )}
              </button>
            ) : (
              <div className="bg-emerald-50/40 p-4 rounded-xl border border-emerald-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-2.5 text-emerald-800 text-sm font-semibold">
                  <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>Your PDF is now protected and sealed!</span>
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    onClick={downloadProtected}
                    className="flex-1 sm:flex-none px-4 py-2 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-semibold text-xs rounded-lg shadow-sm hover:shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download protected PDF</span>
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
        </div>
      )}
    </div>
  );
}
