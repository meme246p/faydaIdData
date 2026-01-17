
import React, { useState } from 'react';

interface ProcessedResult {
  imageUrl: string;
  width: number;
  height: number;
  fileName: string;
}

interface FCNResultProps {
  original: string;
  transformed: string;
  faceImage?: ProcessedResult;
  qrImage?: ProcessedResult;
  fanImage?: ProcessedResult;
  finNumber?: string;
  issueDate?: string;
  expiryDate?: string;
  onReset: () => void;
}

const FCNResult: React.FC<FCNResultProps> = ({ 
  original, 
  transformed, 
  faceImage, 
  qrImage, 
  fanImage, 
  finNumber,
  issueDate,
  expiryDate,
  onReset 
}) => {
  const [copied, setCopied] = useState<string | null>(null);

  const handleCopy = (text: string, label: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(null), 1500);
  };

  const DataRow = ({ label, value, id }: { label: string, value: string, id: string }) => (
    <div 
      onClick={() => handleCopy(value, id)}
      className="group flex flex-col sm:flex-row sm:items-center justify-between py-5 border-b border-white/5 first:border-t hover:bg-white/[0.02] transition-colors px-1 cursor-pointer select-none"
    >
      <div className="flex items-center gap-2 mb-2 sm:mb-0">
        <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest group-hover:text-zinc-400 transition-colors">{label}</span>
      </div>
      <div className="flex items-center gap-3">
         <span className="font-mono text-base text-zinc-300 tracking-tight group-hover:text-white transition-colors">{value || "—"}</span>
         <div className="w-16 text-right">
           <span className={`text-[10px] font-bold uppercase tracking-wider transition-all duration-300 ${copied === id ? 'text-emerald-500 opacity-100' : 'text-zinc-600 opacity-0 group-hover:opacity-100'}`}>
              {copied === id ? 'COPIED' : 'COPY'}
           </span>
         </div>
      </div>
    </div>
  );

  const ImageBlock = ({ title, data, className = "" }: { title: string, data?: ProcessedResult, className?: string }) => {
    if (!data) return null;
    return (
      <div className={`flex flex-col w-full ${className}`}>
        <div className="group relative flex-grow bg-zinc-900/20 border border-white/5 rounded-lg overflow-hidden flex items-center justify-center p-4 transition-all duration-500 hover:border-white/10 w-full h-full">
          <img 
            src={data.imageUrl} 
            alt={title} 
            className="relative z-10 w-full h-full object-contain opacity-90 group-hover:opacity-100 transition-opacity duration-500"
          />
          
          <a 
            href={data.imageUrl} 
            download={data.fileName}
            className="absolute inset-0 z-20 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all duration-300 cursor-pointer"
          >
             <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
          </a>
        </div>
        <div className="mt-3 flex items-center justify-between px-1">
           <span className="text-[10px] font-medium text-zinc-600 uppercase tracking-widest">{title}</span>
           <span className="text-[10px] text-zinc-700 font-mono">{data.width}×{data.height}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 pb-6 border-b border-white/5">
        <div>
          <h2 className="text-xl font-light tracking-wide text-white">Extraction Results</h2>
          <p className="text-zinc-600 text-xs font-medium uppercase tracking-widest mt-2">Verified Output</p>
        </div>
        <button 
          onClick={onReset}
          className="text-xs font-medium text-zinc-500 hover:text-white transition-colors uppercase tracking-widest flex items-center gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Scan New
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        
        {/* LEFT COLUMN: TEXT DATA & FAN CODE */}
        <div className="lg:col-span-8 flex flex-col gap-10">
          
          {/* Main Code Hero */}
          <div className="relative group cursor-pointer" onClick={() => handleCopy(transformed, 'transformed')}>
             <div className="absolute -inset-1 rounded-lg bg-white/5 opacity-0 group-hover:opacity-100 transition duration-500 blur-sm"></div>
             <div className="relative p-8 rounded-lg bg-zinc-900/30 border border-white/5 text-center sm:text-left transition-colors group-hover:bg-zinc-900/50">
                <div className="flex justify-between items-start mb-4">
                  <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block">Processed Code</span>
                  {copied === 'transformed' && (
                    <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest animate-in fade-in">Copied</span>
                  )}
                </div>
                <div className="font-mono text-3xl sm:text-5xl font-light text-white tracking-widest group-hover:text-zinc-200 transition-colors">
                  {transformed}
                </div>
             </div>
          </div>

          {/* Data List */}
          <div className="flex flex-col">
             <DataRow label="FAN Number" value={original} id="original" />
             <DataRow label="Fin Number" value={finNumber || ''} id="finNumber" />
             <DataRow label="Issue Date" value={issueDate || ''} id="issueDate" />
             <DataRow label="Expiry Date" value={expiryDate || ''} id="expiryDate" />
          </div>

          {/* Fan Image - Large & Full Width */}
          <div className="pt-4">
             <ImageBlock title="Fan Barcode" data={fanImage} className="h-48 md:h-56" />
          </div>

        </div>

        {/* RIGHT COLUMN: FACE PHOTO & QR CODE */}
        <div className="lg:col-span-4">
          <div className="sticky top-8 space-y-8">
            {/* Face Image */}
            {faceImage && (
              <div>
                  <div className="group relative rounded-lg border border-white/5 bg-zinc-900/20 p-2 transition-all hover:border-white/10">
                    <div className="aspect-[3/4] w-full overflow-hidden rounded bg-black/20 flex items-center justify-center relative">
                        <div className="absolute inset-0 opacity-[0.05] bg-[url('https://grainy-gradients.vercel.app/noise.svg')]"></div>
                        <img 
                          src={faceImage.imageUrl} 
                          alt="Profile" 
                          className="h-full w-full object-contain"
                        />
                        {/* Hover Overlay */}
                        <a 
                          href={faceImage.imageUrl} 
                          download={faceImage.fileName}
                          className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity duration-300 cursor-pointer"
                        >
                          <span className="text-[10px] font-bold text-white tracking-widest uppercase border border-white/20 px-3 py-1.5 rounded">Download</span>
                        </a>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-zinc-600 px-1">
                    <span className="text-[10px] font-semibold uppercase tracking-widest">Face ID</span>
                    <span className="text-[10px] font-mono">{faceImage.width}×{faceImage.height}</span>
                  </div>
              </div>
            )}

            {/* QR Code - Directly below face */}
            <ImageBlock title="QR Code" data={qrImage} className="aspect-square" />
          </div>
        </div>

      </div>
    </div>
  );
};

export default FCNResult;
