import React from 'react';
import { Loader2 } from 'lucide-react';

export const ProcessingView: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center animate-in fade-in zoom-in-95 duration-500">
      <div className="relative">
        <div className="absolute inset-0 bg-yellow-500 blur-xl opacity-20 rounded-full animate-pulse"></div>
        <div className="relative p-6 bg-slate-800 rounded-2xl border border-slate-700 shadow-2xl">
          <Loader2 className="w-10 h-10 text-yellow-400 animate-spin" />
        </div>
      </div>
      <h3 className="mt-8 text-xl font-semibold text-white">Applying Baldness...</h3>
      <p className="mt-2 text-slate-400 max-w-sm">
        Our AI barber is working on your photo. This might take a few seconds.
      </p>
    </div>
  );
};