import React, { useRef, useState } from 'react';
import { UploadCloud, FileType, CheckCircle2 } from 'lucide-react';
import { ALLOWED_EXTENSIONS } from '../constants';

interface StepUploadProps {
  onFileSelect: (file: File) => void;
  isAnalyzing: boolean;
}

export const StepUpload: React.FC<StepUploadProps> = ({ onFileSelect, isAnalyzing }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndUpload(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Do not preventDefault on change events for file inputs, it can interfere with browser behavior
    if (e.target.files && e.target.files[0]) {
      validateAndUpload(e.target.files[0]);
    }
    // Reset value so the same file can be selected again if needed
    e.target.value = '';
  };

  const validateAndUpload = (file: File) => {
    const ext = "." + file.name.split('.').pop()?.toLowerCase();
    if (ALLOWED_EXTENSIONS.includes(ext)) {
      onFileSelect(file);
    } else {
      alert("Please upload a .pptx, .ppt, or .pdf file");
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto mt-12">
      <div className="text-center mb-10">
        <h2 className="text-3xl font-bold text-gray-900 mb-4">Turn your presentation into a video</h2>
        <p className="text-lg text-gray-600">
          Upload your slides and we'll convert them into a shareable MP4.
          <br /> No complex editing required.
        </p>
      </div>

      <div
        className={`relative flex flex-col items-center justify-center w-full h-80 border-2 border-dashed rounded-3xl transition-all duration-200 ease-in-out cursor-pointer overflow-hidden
        ${dragActive ? "border-indigo-500 bg-indigo-50 scale-[1.01]" : "border-gray-300 bg-white hover:border-gray-400 hover:bg-gray-50"}
        ${isAnalyzing ? "pointer-events-none opacity-80" : ""}
        `}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept={ALLOWED_EXTENSIONS.join(',')}
          onChange={handleChange}
        />

        {isAnalyzing ? (
          <div className="flex flex-col items-center animate-pulse">
            <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mb-4 text-indigo-600">
              <CheckCircle2 className="animate-spin" size={32} />
            </div>
            <p className="text-lg font-medium text-gray-900">Analyzing your slides...</p>
            <p className="text-sm text-gray-500 mt-2">Extracting pages and content</p>
          </div>
        ) : (
          <>
            <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center mb-6 text-indigo-600 shadow-sm">
              <UploadCloud size={40} />
            </div>
            <p className="text-xl font-semibold text-gray-900 mb-2">Click to upload or drag and drop</p>
            <p className="text-sm text-gray-500 mb-6">PPTX, PPT, or PDF (Max 50MB)</p>
            <div className="flex gap-2 text-xs text-gray-400">
               <span className="flex items-center gap-1"><FileType size={12}/> .pptx</span>
               <span className="flex items-center gap-1"><FileType size={12}/> .pdf</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
};