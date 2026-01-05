import React, { useState, useCallback } from 'react';
import { Header } from './components/Header';
import { Dropzone } from './components/Dropzone';
import { ProcessingView } from './components/ProcessingView';
import { ImageResultView } from './components/TranscriptionResult.tsx';
import { AppState, ImageResult } from './types';
import { readFileAsBase64 } from './utils/fileHelpers';
import { makeImageBald } from './services/geminiService';
import { AlertTriangle, Zap, Sparkles, Smile } from 'lucide-react';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>(AppState.IDLE);
  const [result, setResult] = useState<ImageResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileSelect = useCallback(async (file: File) => {
    try {
      setState(AppState.PROCESSING);
      setErrorMsg(null);

      // 1. Convert file to Base64
      const fileData = await readFileAsBase64(file);

      // 2. Call Gemini API to edit image
      const generatedImageBase64 = await makeImageBald(fileData.base64, fileData.mimeType);

      // 3. Set Result
      setResult({
        originalBase64: fileData.base64,
        generatedBase64: generatedImageBase64,
        fileName: file.name
      });
      setState(AppState.COMPLETED);
    } catch (err: any) {
      console.error(err);
      setErrorMsg("Failed to process image. Please try again with a different photo.");
      setState(AppState.ERROR);
    }
  }, []);

  const handleReset = () => {
    setState(AppState.IDLE);
    setResult(null);
    setErrorMsg(null);
  };

  return (
    <div className="min-h-screen bg-slate-950 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black">
      <Header />
      
      <main className="container mx-auto px-4 py-12 flex flex-col items-center justify-center min-h-[calc(100vh-80px)]">
        
        {state === AppState.IDLE && (
          <div className="w-full max-w-3xl text-center space-y-10 animate-in fade-in slide-in-from-bottom-8 duration-700">
            <div className="space-y-6">
              <h2 className="text-5xl md:text-7xl font-extrabold tracking-tight text-white drop-shadow-lg">
                The <span className="text-transparent bg-clip-text bg-gradient-to-br from-yellow-300 to-yellow-600">Baldifier</span>
              </h2>
              <p className="text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed">
                Ever wondered what you or your friends would look like without hair? 
                Upload a photo and let our AI create a photorealistic bald look instantly.
              </p>
            </div>
            
            <Dropzone onFileSelect={handleFileSelect} disabled={false} />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left mt-16">
              {[
                { icon: <Zap className="w-5 h-5 text-yellow-500"/>, title: 'Instant Result', desc: 'Powered by Gemini Flash 2.5 Image' },
                { icon: <Smile className="w-5 h-5 text-yellow-500"/>, title: 'Photorealistic', desc: 'High quality hair removal AI' },
                { icon: <Sparkles className="w-5 h-5 text-yellow-500"/>, title: 'Easy to Use', desc: 'Just drag, drop, and baldify' }
              ].map((item, i) => (
                <div key={i} className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800 backdrop-blur-sm hover:border-slate-700 transition-colors">
                  <div className="mb-4 p-3 bg-slate-800 rounded-lg inline-block">
                    {item.icon}
                  </div>
                  <h4 className="font-bold text-slate-200 mb-2 text-lg">{item.title}</h4>
                  <p className="text-slate-500">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {state === AppState.PROCESSING && (
          <ProcessingView />
        )}

        {state === AppState.COMPLETED && result && (
          <ImageResultView result={result} onReset={handleReset} />
        )}

        {state === AppState.ERROR && (
          <div className="text-center max-w-md animate-in fade-in zoom-in-95">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-500/10 mb-6">
              <AlertTriangle className="w-8 h-8 text-red-500" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">Oops!</h3>
            <p className="text-slate-400 mb-6">{errorMsg || 'An unknown error occurred'}</p>
            <button
              onClick={handleReset}
              className="px-6 py-2.5 rounded-lg bg-slate-800 text-white hover:bg-slate-700 border border-slate-700 font-medium transition-colors"
            >
              Try Again
            </button>
          </div>
        )}

      </main>
    </div>
  );
};

export default App;