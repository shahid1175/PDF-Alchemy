import React, { useState, useMemo } from 'react';
import { 
  Combine, 
  Split, 
  RotateCw, 
  Trash2, 
  Type, 
  Hash, 
  Image as ImageIcon, 
  Lock, 
  PenTool, 
  FileText, 
  FileOutput, 
  ArrowLeft,
  ShieldCheck,
  Search,
  Sparkles,
  Info,
  Braces,
  Terminal,
  Key,
  Palette,
  Calendar,
  Fingerprint,
  Code,
  Link as LinkIcon,
  Settings,
  Sliders,
  Eraser,
  Layers
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Tools Imports
import MergeTool from './components/tools/MergeTool';
import SplitTool from './components/tools/SplitTool';
import RotateTool from './components/tools/RotateTool';
import DeletePagesTool from './components/tools/DeletePagesTool';
import WatermarkTool from './components/tools/WatermarkTool';
import PageNumberTool from './components/tools/PageNumberTool';
import ImageToPdfTool from './components/tools/ImageToPdfTool';
import ProtectTool from './components/tools/ProtectTool';
import SignTool from './components/tools/SignTool';
import TextToPdfTool from './components/tools/TextToPdfTool';
import TextExtractorTool from './components/tools/TextExtractorTool';
import RemoveWatermarkTool from './components/tools/RemoveWatermarkTool';
import RemoveBackgroundTool from './components/tools/RemoveBackgroundTool';

// Developer Tools Imports
import {
  CompressTool,
  JsonPrettyTool,
  Base64Tool,
  JwtTool,
  UrlCodecTool,
  ColorConvTool,
  SqlFormatTool,
  MarkdownLiveTool,
  CronGeneratorTool,
  UuidTool,
  ImgOptTool,
  RegexTool,
  HashGenTool,
  LoremTool,
  CharCountTool,
  GrayscaleTool,
  XmlJsonTool,
  HtmlEntityTool,
  PwGenTool
} from './components/tools/DeveloperTools';

type ToolId =
  | 'merge'
  | 'split'
  | 'rotate'
  | 'delete-pages'
  | 'watermark'
  | 'page-numbers'
  | 'image-to-pdf'
  | 'text-to-pdf'
  | 'protect'
  | 'sign'
  | 'text-extractor'
  | 'remove-watermark'
  | 'remove-background'
  // 19 New Tools
  | 'compress'
  | 'json-pretty'
  | 'base64'
  | 'jwt'
  | 'url-codec'
  | 'color-conv'
  | 'sql-format'
  | 'markdown-live'
  | 'cron'
  | 'uuid'
  | 'img-opt'
  | 'regex'
  | 'hash-gen'
  | 'lorem'
  | 'char-count'
  | 'grayscale'
  | 'xml-json'
  | 'html-entity'
  | 'pw-gen';

interface ToolItem {
  id: ToolId;
  name: string;
  category: 'organize' | 'modify' | 'convert' | 'security';
  shortDesc: string;
  longDesc: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}

export default function App() {
  const [activeTool, setActiveTool] = useState<ToolId | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'organize' | 'modify' | 'convert' | 'security'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const tools: ToolItem[] = [
    {
      id: 'merge',
      name: 'Merge PDF',
      category: 'organize',
      shortDesc: 'Combine multiple PDF files',
      longDesc: 'Combine separate PDF documents into one single file, reordering them manually.',
      icon: Combine,
      color: 'bg-indigo-50 text-indigo-600 border-indigo-100 hover:border-indigo-200 hover:bg-indigo-100/30'
    },
    {
      id: 'split',
      name: 'Split PDF',
      category: 'organize',
      shortDesc: 'Extract page ranges into new files',
      longDesc: 'Split a large PDF file into multiple files by custom page ranges (e.g. 1-3, 5).',
      icon: Split,
      color: 'bg-rose-50 text-rose-600 border-rose-100 hover:border-rose-200 hover:bg-rose-100/30'
    },
    {
      id: 'rotate',
      name: 'Rotate PDF',
      category: 'modify',
      shortDesc: 'Rotate PDF pages visually',
      longDesc: 'Rotate individual pages of a PDF document by 90 degrees clockwise dynamically.',
      icon: RotateCw,
      color: 'bg-amber-50 text-amber-600 border-amber-100 hover:border-amber-200 hover:bg-amber-100/30'
    },
    {
      id: 'delete-pages',
      name: 'Delete Pages',
      category: 'modify',
      shortDesc: 'Prune unwanted pages',
      longDesc: 'Remove empty, duplicate, or redundant pages visually and download a clean PDF.',
      icon: Trash2,
      color: 'bg-red-50 text-red-600 border-red-100 hover:border-red-200 hover:bg-red-100/30'
    },
    {
      id: 'watermark',
      name: 'Add Watermark',
      category: 'modify',
      shortDesc: 'Overlay styled text watermarks',
      longDesc: 'Overlay customizable text watermarks across pages, setting transparency and angles.',
      icon: Type,
      color: 'bg-violet-50 text-violet-600 border-violet-100 hover:border-violet-200 hover:bg-violet-100/30'
    },
    {
      id: 'page-numbers',
      name: 'Page Numbers',
      category: 'modify',
      shortDesc: 'Insert footer page numbering',
      longDesc: 'Add elegant custom page numbering styles in corner regions or center headers.',
      icon: Hash,
      color: 'bg-teal-50 text-teal-600 border-teal-100 hover:border-teal-200 hover:bg-teal-100/30'
    },
    {
      id: 'image-to-pdf',
      name: 'Image to PDF',
      category: 'convert',
      shortDesc: 'Compile images to PDF standard',
      longDesc: 'Convert JPG or PNG photographs into standard, cleanly margins-aligned and padded PDFs.',
      icon: ImageIcon,
      color: 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:border-emerald-200 hover:bg-emerald-100/30'
    },
    {
      id: 'text-to-pdf',
      name: 'Notes to PDF',
      category: 'convert',
      shortDesc: 'Draft formatted text sheets',
      longDesc: 'Compose notes or paragraphs inside a stylized browser visual desk, and build files.',
      icon: FileText,
      color: 'bg-sky-50 text-sky-600 border-sky-100 hover:border-sky-200 hover:bg-sky-100/30'
    },
    {
      id: 'text-extractor',
      name: 'Text Extractor',
      category: 'convert',
      shortDesc: 'Scan file metadata & streams',
      longDesc: 'Instantly decode uncompressed text characters, inspect PDF structures, and save as text logs.',
      icon: FileOutput,
      color: 'bg-indigo-50 text-indigo-600 border-indigo-100 hover:border-indigo-200 hover:bg-indigo-100/30'
    },
    {
      id: 'protect',
      name: 'Protect PDF',
      category: 'security',
      shortDesc: 'Encrypt with safe password',
      longDesc: 'Protect files securely with strong passwords using standards-compliant binary encryption.',
      icon: Lock,
      color: 'bg-red-50 text-red-600 border-red-100 hover:border-red-200 hover:bg-red-100/30'
    },
    {
      id: 'sign',
      name: 'Sign & Stamp',
      category: 'security',
      shortDesc: 'Electronically sign documents',
      longDesc: 'Draw or type cursive signatures on a signature pad, and drag to place stamps on sheets.',
      icon: PenTool,
      color: 'bg-slate-50 text-slate-700 border-slate-100 hover:border-slate-200 hover:bg-slate-100/30'
    },
    {
      id: 'compress',
      name: 'PDF Compressor',
      category: 'convert',
      shortDesc: 'Optimize and compress PDF size',
      longDesc: 'Compress PDF metadata streams, remove orphan index files, and minimize sizes.',
      icon: Sliders,
      color: 'bg-indigo-50 text-indigo-600 border-indigo-100 hover:border-indigo-200'
    },
    {
      id: 'json-pretty',
      name: 'JSON Prettifier',
      category: 'convert',
      shortDesc: 'Beautify and validate JSON data',
      longDesc: 'Validate syntax structures, highlight matches, and print prettified structures.',
      icon: Braces,
      color: 'bg-amber-50 text-amber-600 border-amber-100 hover:border-amber-200'
    },
    {
      id: 'base64',
      name: 'Base64 Converter',
      category: 'convert',
      shortDesc: 'Encode or decode Base64 data',
      longDesc: 'Convert files or text fragments back-and-forth between binary data formats.',
      icon: Terminal,
      color: 'bg-rose-50 text-rose-600 border-rose-100'
    },
    {
      id: 'jwt',
      name: 'JWT Debugger',
      category: 'security',
      shortDesc: 'Inspect and decode JWT tokens',
      longDesc: 'Instantly translate JSON Web Tokens on your browser securely, inspecting sections.',
      icon: Key,
      color: 'bg-emerald-50 text-emerald-600 border-emerald-100'
    },
    {
      id: 'url-codec',
      name: 'URL Codec',
      category: 'convert',
      shortDesc: 'Encode or decode URL texts',
      longDesc: 'Encode browser queries, parameters, or safely decode unreadable link elements.',
      icon: LinkIcon,
      color: 'bg-indigo-50 text-indigo-600 border-indigo-100'
    },
    {
      id: 'color-conv',
      name: 'Color Converter',
      category: 'modify',
      shortDesc: 'Convert RGB, HEX and HSL colors',
      longDesc: 'Convert exact hexadecimal tables, RGB metrics, and custom HSL structures seamlessly.',
      icon: Palette,
      color: 'bg-violet-50 text-violet-600 border-violet-100'
    },
    {
      id: 'sql-format',
      name: 'SQL Formatter',
      category: 'convert',
      shortDesc: 'Prettify SQL database queries',
      longDesc: 'Normalize query strings and indent SQL keywords with readable indices blocks.',
      icon: Code,
      color: 'bg-teal-50 text-teal-600 border-teal-100'
    },
    {
      id: 'markdown-live',
      name: 'Markdown Live Preview',
      category: 'modify',
      shortDesc: 'Write and preview HTML drafts',
      longDesc: 'Directly render markdown formatting, headings, and lists on a neat side-by-side desk.',
      icon: FileText,
      color: 'bg-sky-50 text-sky-600 border-sky-100'
    },
    {
      id: 'cron',
      name: 'Cron Generator',
      category: 'organize',
      shortDesc: 'Generate crontab schedule formats',
      longDesc: 'Select times visually to build valid Cron expression logs for cloud triggers.',
      icon: Calendar,
      color: 'bg-teal-50 text-teal-600 border-teal-100'
    },
    {
      id: 'uuid',
      name: 'UUID Bulk Generator',
      category: 'convert',
      shortDesc: 'Generate secure unique UUID tokens',
      longDesc: 'Generate cryptographically random UUID v4 values with instant clipboard copying options.',
      icon: Fingerprint,
      color: 'bg-violet-50 text-violet-600 border-violet-100'
    },
    {
      id: 'img-opt',
      name: 'Image Optimizer',
      category: 'convert',
      shortDesc: 'Compress image quality factors',
      longDesc: 'Re-encode PNG or JPG pictures with dynamic custom quality percentages locally.',
      icon: ImageIcon,
      color: 'bg-indigo-50 text-indigo-600 border-indigo-100'
    },
    {
      id: 'regex',
      name: 'RegEx Sandbox',
      category: 'modify',
      shortDesc: 'Test and debug regex strings',
      longDesc: 'Examine regular expression pattern matches, capture indexes, and filter body characters.',
      icon: Braces,
      color: 'bg-rose-50 text-rose-600 border-rose-100'
    },
    {
      id: 'hash-gen',
      name: 'Secure Hash Calculator',
      category: 'security',
      shortDesc: 'Generate SHA256 and MD5 hashes',
      longDesc: 'Compute irreversible cryptographic checksums locally using pure browser window arrays.',
      icon: Settings,
      color: 'bg-amber-50 text-amber-600 border-amber-105'
    },
    {
      id: 'lorem',
      name: 'Lorem Ipsum Generator',
      category: 'modify',
      shortDesc: 'Draft placeholder template sentences',
      longDesc: 'Create randomized placeholder word blocks to outline pages and check alignments.',
      icon: FileOutput,
      color: 'bg-slate-50 text-slate-700 border-slate-100'
    },
    {
      id: 'char-count',
      name: 'Length Stats Counter',
      category: 'convert',
      shortDesc: 'Analyze characters, lines and words',
      longDesc: 'Count total words, whitespaces, lines and standard lengths indexes instantly on input stream.',
      icon: Hash,
      color: 'bg-emerald-50 text-emerald-600 border-emerald-100'
    },
    {
      id: 'grayscale',
      name: 'PDF Grayscale Converter',
      category: 'modify',
      shortDesc: 'Transform color spaces to monochrome',
      longDesc: 'Rewrite PDF page layout structures to convert image and vector streams to grayscale indexes.',
      icon: Split,
      color: 'bg-teal-50 text-teal-600 border-teal-100'
    },
    {
      id: 'xml-json',
      name: 'XML & JSON Syncer',
      category: 'convert',
      shortDesc: 'Convert XML streams to JSON formats',
      longDesc: 'Re-structure XML tags and attributes into standard JSON arrays, or reconstruct tags.',
      icon: Code,
      color: 'bg-amber-50 text-amber-600 border-amber-100'
    },
    {
      id: 'html-entity',
      name: 'HTML Entities Encoder',
      category: 'convert',
      shortDesc: 'Escape text into safer XML strings',
      longDesc: 'Encode or decode markup code blocks into escaped HTML entity arrays securely.',
      icon: Terminal,
      color: 'bg-indigo-50 text-indigo-600 border-indigo-100'
    },
    {
      id: 'pw-gen',
      name: 'Password Generator',
      category: 'security',
      shortDesc: 'Generate secure password keys',
      longDesc: 'Generate secure phrases with customizable lengths and character filters locally.',
      icon: Key,
      color: 'bg-rose-50 text-rose-600 border-rose-100'
    },
    {
      id: 'remove-watermark',
      name: 'Remove Watermark',
      category: 'modify',
      shortDesc: 'Strip text or stamp watermarks',
      longDesc: 'Wipe software watermarks, graphic stamps, and overlay annotation lines cleanly from PDF.',
      icon: Eraser,
      color: 'bg-indigo-50 text-indigo-600 border-indigo-100'
    },
    {
      id: 'remove-background',
      name: 'Remove Background',
      category: 'modify',
      shortDesc: 'Clear page backgrounds and textures',
      longDesc: 'Remove solid page background vector shapes and full-size textured images to save printer ink.',
      icon: Layers,
      color: 'bg-sky-50 text-sky-600 border-sky-100'
    }
  ];

  const filteredTools = useMemo(() => {
    return tools.filter((tool) => {
      const matchesCategory = selectedCategory === 'all' || tool.category === selectedCategory;
      const matchesSearch = tool.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            tool.shortDesc.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [selectedCategory, searchQuery]);

  const renderActiveTool = () => {
    switch (activeTool) {
      case 'merge': return <MergeTool />;
      case 'split': return <SplitTool />;
      case 'rotate': return <RotateTool />;
      case 'delete-pages': return <DeletePagesTool />;
      case 'watermark': return <WatermarkTool />;
      case 'page-numbers': return <PageNumberTool />;
      case 'image-to-pdf': return <ImageToPdfTool />;
      case 'protect': return <ProtectTool />;
      case 'sign': return <SignTool />;
      case 'text-to-pdf': return <TextToPdfTool />;
      case 'text-extractor': return <TextExtractorTool />;
      case 'compress': return <CompressTool />;
      case 'json-pretty': return <JsonPrettyTool />;
      case 'base64': return <Base64Tool />;
      case 'jwt': return <JwtTool />;
      case 'url-codec': return <UrlCodecTool />;
      case 'color-conv': return <ColorConvTool />;
      case 'sql-format': return <SqlFormatTool />;
      case 'markdown-live': return <MarkdownLiveTool />;
      case 'cron': return <CronGeneratorTool />;
      case 'uuid': return <UuidTool />;
      case 'img-opt': return <ImgOptTool />;
      case 'regex': return <RegexTool />;
      case 'hash-gen': return <HashGenTool />;
      case 'lorem': return <LoremTool />;
      case 'char-count': return <CharCountTool />;
      case 'grayscale': return <GrayscaleTool />;
      case 'xml-json': return <XmlJsonTool />;
      case 'html-entity': return <HtmlEntityTool />;
      case 'pw-gen': return <PwGenTool />;
      case 'remove-watermark': return <RemoveWatermarkTool />;
      case 'remove-background': return <RemoveBackgroundTool />;
      default: return null;
    }
  };

  return (
    <div className="min-h-screen bg-[#fafafc] text-[#1e293b] font-sans antialiased flex flex-row overflow-hidden" id="app-root">
      
      {/* 1. LEFT DESKTOP SIDEBAR */}
      <aside className="hidden lg:flex w-64 border-r border-[#e2e8f0]/65 flex-col bg-white shrink-0 select-none justify-between relative z-10">
        <div className="flex flex-col">
          {/* Logo Frame */}
          <div 
            className="h-16 border-b border-[#e2e8f0]/65 flex items-center px-6 gap-3 cursor-pointer hover:bg-slate-50/50 transition-colors"
            onClick={() => { setActiveTool(null); setSelectedCategory('all'); setSearchQuery(''); }}
          >
            <div className="w-8 h-8 bg-gradient-to-tr from-indigo-600 to-violet-600 rounded-lg flex items-center justify-center text-white font-bold shadow-md shadow-indigo-100">
              <Sparkles className="w-4.5 h-4.5 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-black tracking-widest text-[#0f172a] uppercase leading-none">
                PDF ALCHEMY
              </span>
              <span className="text-[10px] font-bold text-indigo-600 tracking-wider">SECURE WORKSHOP</span>
            </div>
          </div>

          {/* Sidebar Nav Links */}
          <div className="p-4 space-y-1.5">
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-3 mb-2">
              Tool Categories
            </h3>
            
            {([
              { id: 'all', label: 'All Developer Tools', count: 32 },
              { id: 'organize', label: 'Organize PDFs', count: 4 },
              { id: 'modify', label: 'Edit & Modify', count: 10 },
              { id: 'convert', label: 'Convert Formats', count: 13 },
              { id: 'security', label: 'Security & Access', count: 5 }
            ] as const).map((cat) => {
              const active = selectedCategory === cat.id && !activeTool;
              return (
                <button
                  key={cat.id}
                  onClick={() => {
                    setActiveTool(null);
                    setSelectedCategory(cat.id);
                  }}
                  className={`w-full h-10 px-3 rounded-lg flex items-center justify-between text-xs font-semibold transition-all cursor-pointer group ${
                    active
                      ? 'bg-indigo-50/80 text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate">{cat.label}</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    active 
                      ? 'bg-indigo-100/80 text-indigo-700' 
                      : 'bg-slate-100 text-slate-400 group-hover:bg-slate-200/50 group-hover:text-slate-600'
                  }`}>
                    {cat.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Info card at the bottom */}
        <div className="p-4 border-t border-[#e2e8f0]/65 bg-slate-50/50">
          <div className="p-3 bg-white rounded-xl border border-[#e2e8f0]/65 space-y-2">
            <div className="flex items-center gap-2 text-indigo-600 font-bold text-[10px] tracking-wider uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-pulse"></span>
              <span>Secure Cloud Gateway</span>
            </div>
            <p className="text-[10px] text-slate-500 leading-relaxed font-semibold">
              Files are securely uploaded, processed in transient sandboxed instances, and immediately deleted forever after compilation.
            </p>
          </div>
        </div>
      </aside>

      {/* 2. MAIN HUB RENDER SCREEN */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        
        {/* TOP COMMAND NAVIGATION */}
        <header className="h-16 bg-white border-b border-[#e2e8f0]/65 flex items-center px-4 md:px-8 justify-between shrink-0 sticky top-0 z-40 select-none">
          {/* Breadcrumb Info Display */}
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 overflow-hidden pr-3">
            <span 
              className="hover:text-indigo-600 cursor-pointer transition-colors whitespace-nowrap"
              onClick={() => { setActiveTool(null); setSelectedCategory('all'); }}
            >
              Dashboard
            </span>
            <span className="text-slate-300">/</span>
            {activeTool ? (
              <>
                <span 
                  className="hover:text-indigo-600 cursor-pointer transition-colors whitespace-nowrap"
                  onClick={() => setActiveTool(null)}
                >
                  Tools
                </span>
                <span className="text-slate-300">/</span>
                <span className="text-[#0f172a] font-bold truncate">
                  {tools.find(t => t.id === activeTool)?.name}
                </span>
              </>
            ) : (
              <span className="text-[#0f172a] font-bold uppercase tracking-wider text-[10px]">
                {selectedCategory === 'all' ? 'All Workspace Utilities' : selectedCategory}
              </span>
            )}
          </div>

          {/* Centered Compact Search Frame */}
          <div className="flex-1 max-w-md mx-4 md:mx-10 relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setActiveTool(null);
                setSearchQuery(e.target.value);
              }}
              placeholder="Search secure PDF and code formatter tools..."
              className="w-full h-9 bg-[#f1f5f9]/80 border border-transparent rounded-lg pl-9 pr-12 text-xs focus:outline-none focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all font-medium placeholder-slate-400 text-slate-800"
            />
            <div className="absolute left-3 top-2.5">
              <Search className="w-3.5 h-3.5 text-slate-400" />
            </div>
            <div className="absolute right-3 top-2">
              <span className="text-[9px] font-bold text-slate-400 border border-slate-200 rounded px-1.5 py-0.5 bg-white uppercase shadow-2xs">
                ⌘K
              </span>
            </div>
          </div>

          {/* System Control Elements */}
          <div className="flex items-center gap-2 shrink-0">
            <button 
              onClick={() => {
                setActiveTool(null);
                const footerElement = document.getElementById('footer-marker');
                if (footerElement) footerElement.scrollIntoView({ behavior: 'smooth' });
              }}
              className="h-8 px-3 text-xs font-bold text-slate-600 hover:bg-slate-50 border border-transparent hover:border-slate-200.5 rounded-lg transition-all hidden sm:block"
            >
              Docs Library
            </button>
            <div className="flex items-center gap-1.5 h-8 px-3 bg-sky-50 border border-sky-100 rounded-lg text-sky-800 text-[10px] font-bold uppercase tracking-wider shrink-0">
              <ShieldCheck className="w-3.5 h-3.5 text-sky-600" />
              <span className="hidden md:inline">Secure Upload Server</span>
              <span className="md:hidden">Cloud</span>
            </div>
          </div>
        </header>

        {/* CONTAINER WORK DESK ZONE */}
        <main className="flex-1 overflow-y-auto bg-[#fafafc] p-4 md:p-8 flex flex-col justify-between">
          <AnimatePresence mode="wait">
            {!activeTool ? (
              /* DASHBOARD / GRID FRAME */
              <motion.div
                key="dashboard"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-6 max-w-7xl w-full mx-auto"
              >
                {/* Hero section */}
                <div className="p-6 md:p-8 rounded-2xl border border-slate-100/80 bg-white/95 shadow-sm space-y-4 relative overflow-hidden bg-grid-pattern">
                  <div className="absolute top-0 right-0 p-8 opacity-5 text-indigo-600">
                    <Sparkles className="w-48 h-48" />
                  </div>
                  
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-[10px] font-semibold tracking-wider uppercase">
                    <Sparkles className="w-3 h-3 text-indigo-600" />
                    <span>PDF ALCHEMY COMPILER • v4.12.0</span>
                  </div>
                  
                  <div className="space-y-2 max-w-3xl">
                    <h2 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight uppercase">
                      Cloud-Based Document Workshop
                    </h2>
                    <p className="text-xs text-slate-500 leading-relaxed font-semibold">
                      Select custom-designed developer options. Build interactive watermarks, redact elements, verify cryptographic signatures, and format files safely. 
                      All files are uploaded over SSL, processed in memory on secure container nodes, and deleted immediately after compilation.
                    </p>
                  </div>
                </div>

                {/* Grid Header category selector for mobile views */}
                <div className="flex lg:hidden overflow-x-auto pb-1 gap-2 shrink-0 select-none">
                  {([
                    { id: 'all', label: 'All Tools' },
                    { id: 'organize', label: 'Organize' },
                    { id: 'modify', label: 'Edit & Modify' },
                    { id: 'convert', label: 'Convert' },
                    { id: 'security', label: 'Security' }
                  ] as const).map((catName) => {
                    return (
                      <button
                        key={catName.id}
                        onClick={() => setSelectedCategory(catName.id)}
                        className={`text-[10px] font-bold tracking-wider px-3.5 py-1.5 rounded-full border shrink-0 transition-all ${
                          selectedCategory === catName.id
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                            : 'bg-white text-slate-500 border-slate-200.5 hover:text-slate-800'
                        }`}
                      >
                        {catName.label.toUpperCase()}
                      </button>
                    );
                  })}
                </div>

                {/* BENTO GRID */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4" id="tools-bento-grid">
                  {filteredTools.length > 0 ? (
                    filteredTools.map((tool) => {
                      const Icon = tool.icon;
                      // Establish beautiful hover borders and shadows depending on category
                      const isHighValue = [
                        'merge', 'split', 'watermark', 'protect', 
                        'sign', 'remove-watermark', 'remove-background'
                      ].includes(tool.id);

                      const colorConfig = 
                        tool.category === 'organize' ? { bg: 'bg-indigo-50/70 text-indigo-600', hoverBg: 'group-hover:bg-indigo-600 group-hover:text-white', lightBorder: 'border-indigo-100', hoverBorder: 'hover:border-indigo-300' } :
                        tool.category === 'modify' ? { bg: 'bg-amber-50/70 text-amber-600', hoverBg: 'group-hover:bg-amber-600 group-hover:text-white', lightBorder: 'border-amber-100', hoverBorder: 'hover:border-amber-300' } :
                        tool.category === 'convert' ? { bg: 'bg-emerald-50/70 text-emerald-600', hoverBg: 'group-hover:bg-emerald-600 group-hover:text-white', lightBorder: 'border-emerald-100', hoverBorder: 'hover:border-emerald-300' } :
                        { bg: 'bg-rose-50/70 text-rose-600', hoverBg: 'group-hover:bg-rose-600 group-hover:text-white', lightBorder: 'border-rose-100', hoverBorder: 'hover:border-rose-300' };

                      return (
                        <motion.div
                          key={tool.id}
                          layoutId={`card-${tool.id}`}
                          onClick={() => setActiveTool(tool.id)}
                          whileHover={{ y: -3, scale: 1.008 }}
                          transition={{ type: "spring", stiffness: 400, damping: 25 }}
                          className={`bg-white border border-[#e2e8f0]/65 rounded-xl p-5 flex flex-col justify-between hover:shadow-md ${colorConfig.hoverBorder} transition-all cursor-pointer group relative overflow-hidden ${
                            isHighValue ? 'md:col-span-2 md:shadow-xs border-slate-200/90' : ''
                          }`}
                        >
                          {/* Top Card Section */}
                          <div>
                            <div className="flex items-center justify-between mb-4">
                              <div className={`w-10 h-10 rounded-lg flex items-center justify-center border transition-all ${colorConfig.bg} ${colorConfig.lightBorder} ${colorConfig.hoverBg}`}>
                                <Icon className="w-5 h-5 group-hover:scale-110 transition-transform" />
                              </div>
                              <span className="text-[9px] font-bold text-slate-400 bg-slate-50 border border-slate-100 rounded px-2 py-0.5 uppercase tracking-wider">
                                {tool.category}
                              </span>
                            </div>
                            
                            <h3 className="font-bold text-sm text-slate-800 group-hover:text-indigo-600 transition-colors mb-2 leading-tight flex items-center gap-1.5">
                              {tool.name}
                              {isHighValue && (
                                <span className="text-[9px] text-indigo-600 bg-indigo-50 px-1.5 py-0.2 rounded-full font-bold uppercase">
                                  PREMIUM
                                </span>
                              )}
                            </h3>
                            <p className="text-xs text-slate-500 leading-relaxed font-normal">
                              {isHighValue ? tool.longDesc : tool.shortDesc}
                            </p>
                          </div>

                          {/* Footer Info line */}
                          <div className="mt-5 pt-3 border-t border-[#e2e8f0]/45 flex items-center justify-between text-[10px] font-bold tracking-wider uppercase">
                            <span className="text-slate-400 group-hover:text-indigo-600 transition-colors">
                              CLOUD PROCESSING • AUTO-DELETED
                            </span>
                            <span className="text-indigo-600 group-hover:translate-x-0.5 transition-transform normal-case font-bold flex items-center gap-1">
                              Configure Panel <span className="text-xs font-semibold">→</span>
                            </span>
                          </div>
                        </motion.div>
                      );
                    })
                  ) : (
                    <div className="col-span-full py-16 text-center text-slate-400 bg-white border border-slate-200/60 rounded-xl max-w-lg mx-auto w-full">
                      <Info className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                      <p className="text-sm font-semibold text-slate-700">No tools match your active filter search.</p>
                      <button
                        onClick={() => { setSelectedCategory('all'); setSearchQuery(''); }}
                        className="text-xs text-indigo-600 hover:text-indigo-800 font-bold mt-2 border border-indigo-200 px-3 py-1 rounded-lg bg-indigo-50/55"
                      >
                        Reset Filter Queries
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            ) : (
              /* ACTIVE WORKSPACE DESIGN */
              <motion.div
                key="active-tool-workspace"
                initial={{ opacity: 0, scale: 0.99 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.99 }}
                className="space-y-6 max-w-7xl w-full mx-auto"
              >
                {/* Visual Header Status Panel */}
                <div className="bg-white border border-[#e2e8f0]/65 p-4 rounded-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 select-none">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setActiveTool(null)}
                      className="h-8 w-8 bg-slate-50 hover:bg-slate-100 border border-slate-250 text-slate-600 rounded-lg transition-all flex items-center justify-center cursor-pointer hover:-translate-x-0.5"
                      title="Back to Dashboard"
                    >
                      <ArrowLeft className="w-4 h-4 text-slate-400" />
                    </button>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-800 uppercase tracking-tight">
                          {tools.find(t => t.id === activeTool)?.name}
                        </span>
                        <span className="text-[9px] font-bold text-sky-600 bg-sky-50 border border-sky-100 px-2 py-0.5 rounded-md">
                          SECURE ENDPOINT
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 font-semibold leading-none mt-1">
                        Cloud Processing Active • Files are immediately deleted after the task
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 w-full md:w-auto md:justify-end">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 bg-slate-50 border border-slate-150 px-2.5 py-1 rounded-md">
                      <span className="h-2 w-2 rounded-full bg-sky-500 animate-pulse shrink-0"></span>
                      <span className="uppercase">Secure Upload Server</span>
                    </div>
                    <button
                      onClick={() => setActiveTool(null)}
                      className="px-3.5 py-1 bg-gradient-to-tr from-slate-800 to-slate-900 border border-transparent text-white text-[10px] font-bold uppercase rounded-lg shadow-sm hover:shadow transition-colors ml-auto md:ml-0 cursor-pointer"
                    >
                      Close Interface
                    </button>
                  </div>
                </div>

                {/* Splitting Workbench Area */}
                <div className="bg-white border border-[#e2e8f0]/65 rounded-2xl p-6 shadow-sm min-h-[500px]">
                  {renderActiveTool()}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* HIGH-FIDELITY FOOTER BAR */}
        <footer className="h-10 bg-[#f1f5f9]/45 border-t border-[#e2e8f0]/65 px-4 md:px-8 flex items-center shrink-0 justify-between w-full mt-auto select-none" id="footer-marker">
          <div className="flex items-center gap-4">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
              © 2026 PDF ALCHEMY • ALL RIGHTS RESERVED
            </span>
            <div className="w-px h-3 bg-slate-205 hidden sm:block"></div>
            <span className="text-[9px] font-bold text-slate-400 leading-none hover:text-indigo-600 cursor-pointer uppercase tracking-wider hidden sm:block">Instant Shredding</span>
            <div className="w-px h-3 bg-slate-205 hidden sm:block"></div>
            <span className="text-[9px] font-bold text-slate-400 leading-none hover:text-indigo-600 cursor-pointer uppercase tracking-wider hidden sm:block">Cloud Node Metrics</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1.5 text-[9px] text-sky-600 font-black tracking-wider uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-sky-500"></span>
              <span>Secure Upload Gate</span>
            </div>
            <span className="text-[9px] font-bold text-slate-400 bg-slate-100 border border-slate-155 rounded-md px-2 py-0.5 shadow-2xs">
              V4.12.0-STABLE
            </span>
          </div>
        </footer>
      </div>

    </div>
  );
}
