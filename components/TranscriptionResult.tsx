import React from 'react';
import { Download, RefreshCw, ArrowRight } from 'lucide-react';
import { ImageResult } from '../types';
import { downloadImage } from '../utils/fileHelpers';

interface Props {
  result: ImageResult;
  onReset: () => void;
}

export const ImageResultView: React.FC<Props> = ({ result, onReset }) => {
  return (
    <div className="w-full max-w-5xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8">
        <div>
          <h2 className="text-2xl font-bold text-white">Transformation Complete</h2>
          <p className="text-slate-400">Behold the new look!</p>
        </div>
        
        <div className="flex items-center gap-3">
          <button
            onClick={onReset}
            className="px-4 py-2 rounded-lg text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-colors flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Try Another
          </button>
          <button
            onClick={() => downloadImage(result.generatedBase64, result.fileName)}
            className="px-6 py-2.5 rounded-lg text-sm font-bold text-slate-900 bg-yellow-500 hover:bg-yellow-400 shadow-lg shadow-yellow-500/20 transition-all hover:scale-105 active:scale-95 flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Download Result
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center justify-items-center">
        {/* Original */}
        <div className="relative group w-full max-w-md aspect-square rounded-2xl overflow-hidden border border-slate-700 bg-slate-900 shadow-xl">
          <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full text-xs font-medium text-white z-10">
            Original
          </div>
          <img 
            src={`data:image/png;base64,${result.originalBase64}`} 
            alt="Original" 
            className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
          />
        </div>

        {/* Arrow for desktop */}
        <div className="hidden md:flex justify-center text-slate-600">
          <ArrowRight className="w-8 h-8" />
        </div>

        {/* Result */}
        <div className="relative group w-full max-w-md aspect-square rounded-2xl overflow-hidden border-2 border-yellow-500/50 bg-slate-900 shadow-2xl shadow-yellow-900/20">
           <div className="absolute top-4 left-4 bg-yellow-500 px-3 py-1 rounded-full text-xs font-bold text-slate-900 z-10 shadow-lg">
            Baldified
          </div>
          <img 
            src={`data:image/png;base64,${result.generatedBase64}`} 
            alt="Bald Result" 
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center p-6">
             <button 
                onClick={() => downloadImage(result.generatedBase64, result.fileName)}
                className="bg-white text-slate-900 px-4 py-2 rounded-lg font-bold text-sm hover:bg-slate-100 transition-colors"
             >
               Download
             </button>
          </div>
        </div>
      </div>
    </div>
  );
};