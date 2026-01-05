import React from 'react';
import { Sparkles, UserX } from 'lucide-react';

export const Header: React.FC = () => {
  return (
    <header className="w-full py-6 px-4 sm:px-8 border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-5xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-yellow-500 rounded-xl shadow-lg shadow-yellow-500/20">
            <UserX className="w-6 h-6 text-slate-900" />
          </div>
          <div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-yellow-400 to-yellow-200">
              The Baldifier
            </h1>
            <p className="text-xs text-slate-500 font-medium tracking-wide">POWERED BY GEMINI NANO BANANA</p>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-2 text-sm font-medium text-slate-400 bg-slate-800/50 px-3 py-1.5 rounded-full border border-slate-700/50">
          <Sparkles className="w-4 h-4 text-yellow-500" />
          <span>Instant Transformation</span>
        </div>
      </div>
    </header>
  );
};