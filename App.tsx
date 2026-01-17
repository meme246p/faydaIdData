
import React, { useState, useRef } from 'react';
import { extractFCN, FCNResultData } from './services/pdfService';
import FCNResult from './components/FCNResult';

const Footer = () => (
  <footer className="w-full flex flex-col items-center justify-center border-t border-white/5 pt-8 pb-4 animate-in fade-in slide-in-from-bottom-2 duration-1000 mt-auto">
    <p className="text-xs font-semibold text-zinc-500 tracking-widest uppercase mb-2">For Printing Houses</p>
    <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 text-[10px] text-zinc-600 font-mono">
      <span>DEV: ABDULBARI NURELDIN</span>
      <span className="hidden sm:inline text-zinc-800">•</span>
      <a href="tel:+251939798301" className="hover:text-zinc-400 transition-colors tracking-wider">
        +251 93 979 8301
      </a>
    </div>
  </footer>
);

const App: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<FCNResultData | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && selectedFile.type === 'application/pdf') {
      setFile(selectedFile);
      setError(null);
      setResult(null);
      // Auto process on selection for smoother flow
      handleProcess(selectedFile);
    } else if (selectedFile) {
      setError("Please select a PDF file.");
    }
  };

  const handleProcess = async (fileToProcess: File) => {
    setLoading(true);
    setError(null);
    try {
      const data = await extractFCN(fileToProcess);
      setResult(data);
    } catch (err: any) {
      setError(err.message || "Failed to process file.");
      setFile(null); // Reset file on error so user can try again easily
    } finally {
      setLoading(false);
    }
  };

  // Main wrapper class to ensure full height
  const wrapperClass = "flex flex-col w-full min-h-[calc(100vh-4rem)] md:min-h-[calc(100vh-6rem)]";

  if (result) {
    return (
      <div className={wrapperClass}>
        <div className="flex-grow flex flex-col">
           <FCNResult 
            original={result.original} 
            transformed={result.transformed}
            faceImage={result.faceImage}
            qrImage={result.qrImage}
            fanImage={result.fanImage}
            finNumber={result.finNumber}
            issueDate={result.issueDate}
            expiryDate={result.expiryDate}
            onReset={() => {
              setResult(null);
              setFile(null);
              if (fileInputRef.current) fileInputRef.current.value = '';
            }} 
          />
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className={`${wrapperClass} items-center justify-center`}>
      <div className="flex-grow flex flex-col items-center justify-center w-full">
        <div className="text-center mb-12 space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-white">Information Extractor</h1>
          <p className="text-zinc-500 text-lg font-light">Secure, local-only PDF processing.</p>
        </div>

        <div className="w-full max-w-md animate-in fade-in scale-95 duration-700 delay-100">
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept="application/pdf" 
            className="hidden" 
          />

          <div 
            onClick={() => !loading && fileInputRef.current?.click()}
            className={`
              group relative overflow-hidden rounded-2xl border-2 border-dashed 
              transition-all duration-300 cursor-pointer h-64 flex flex-col items-center justify-center
              ${loading 
                ? 'border-zinc-800 bg-zinc-900/20 cursor-wait' 
                : 'border-zinc-800 bg-zinc-900/10 hover:bg-zinc-900/40 hover:border-zinc-600 hover:shadow-2xl hover:shadow-zinc-900/20'
              }
            `}
          >
            {loading ? (
               <div className="flex flex-col items-center gap-4">
                  <div className="w-8 h-8 border-2 border-zinc-600 border-t-white rounded-full animate-spin"></div>
                  <span className="text-sm font-medium text-zinc-500 animate-pulse">Processing Document...</span>
               </div>
            ) : (
               <>
                  <div className="mb-6 p-4 rounded-full bg-zinc-900/50 group-hover:scale-110 transition-transform duration-300">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-zinc-400 group-hover:text-white transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                  </div>
                  <span className="text-lg font-medium text-zinc-300 group-hover:text-white transition-colors">Upload PDF</span>
                  <span className="text-sm text-zinc-500 mt-2">Click to browse files</span>
               </>
            )}
          </div>

          {error && (
            <div className="mt-6 p-4 rounded-xl bg-red-900/10 border border-red-900/20 text-center animate-in slide-in-from-top-2">
              <p className="text-sm font-medium text-red-400">{error}</p>
            </div>
          )}
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default App;
