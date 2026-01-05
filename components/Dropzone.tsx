import React, { useRef, useState } from 'react';
import { UploadCloud, Image as ImageIcon, AlertCircle } from 'lucide-react';

interface DropzoneProps {
  onFileSelect: (file: File) => void;
  disabled: boolean;
}

export const Dropzone: React.FC<DropzoneProps> = ({ onFileSelect, disabled }) => {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const validateAndProcessFile = (file: File) => {
    setError(null);
    // 5MB limit for images
    const maxSize = 5 * 1024 * 1024; 
    
    if (!file.type.startsWith('image/')) {
      setError("Please upload a valid image file (JPG, PNG, WebP).");
      return;
    }

    if (file.size > maxSize) {
      setError("File is too large (Max 5MB).");
      return;
    }

    onFileSelect(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndProcessFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      validateAndProcessFile(e.target.files[0]);
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto">
      <div
        onClick={() => !disabled && inputRef.current?.click()}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          relative group cursor-pointer
          flex flex-col items-center justify-center
          w-full h-80 rounded-3xl
          border-2 border-dashed transition-all duration-300 ease-out
          ${
            isDragging
              ? 'border-yellow-500 bg-yellow-500/10 scale-[1.02]'
              : 'border-slate-700 hover:border-yellow-400 hover:bg-slate-800/50 bg-slate-800/20'
          }
          ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
        `}
      >
        <input
          type="file"
          ref={inputRef}
          onChange={handleChange}
          accept="image/*"
          className="hidden"
          disabled={disabled}
        />
        
        <div className="flex flex-col items-center gap-4 text-center p-6">
          <div className={`
            p-5 rounded-full transition-colors duration-300
            ${isDragging ? 'bg-yellow-500 text-slate-900' : 'bg-slate-800 text-yellow-500 group-hover:bg-yellow-500 group-hover:text-slate-900'}
          `}>
            {isDragging ? <ImageIcon className="w-10 h-10" /> : <UploadCloud className="w-10 h-10" />}
          </div>
          <div>
            <p className="text-xl font-bold text-slate-200">
              {isDragging ? 'Drop photo here' : 'Upload a photo'}
            </p>
            <p className="text-sm text-slate-500 mt-2 max-w-xs mx-auto">
              Drop a clear headshot for best results. Supported formats: JPG, PNG, WebP
            </p>
          </div>
        </div>
      </div>
      
      {error && (
        <div className="mt-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center gap-2 text-red-400 text-sm animate-in fade-in slide-in-from-top-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};