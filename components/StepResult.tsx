import React, { useEffect, useRef } from 'react';
import { Download, RefreshCw, CheckCircle } from 'lucide-react';

interface StepResultProps {
  videoUrl: string | null;
  format: { ext: string; mime: string };
  onReset: () => void;
}

export const StepResult: React.FC<StepResultProps> = ({ videoUrl, format, onReset }) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && videoUrl) {
      videoRef.current.load();
    }
  }, [videoUrl]);

  const fileName = `slidecast-presentation.${format.ext}`;

  return (
    <div className="w-full max-w-4xl mx-auto mt-8 animate-fade-in">
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 bg-green-100 text-green-700 px-4 py-1.5 rounded-full text-sm font-medium mb-4">
          <CheckCircle size={16} />
          Video Generated Successfully
        </div>
        <h2 className="text-3xl font-bold text-gray-900">Your video is ready!</h2>
      </div>

      <div className="bg-black rounded-xl overflow-hidden shadow-2xl mx-auto mb-8 aspect-video max-w-2xl border-4 border-gray-900">
        {videoUrl ? (
          <video 
            ref={videoRef}
            className="w-full h-full" 
            controls 
            autoPlay 
            loop
          >
            <source src={videoUrl} type={format.mime} />
            Your browser does not support the video tag.
          </video>
        ) : (
          <div className="w-full h-full flex items-center justify-center text-white">
            Loading Preview...
          </div>
        )}
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
        <a 
          href={videoUrl || '#'} 
          download={fileName}
          className={`flex items-center gap-2 px-8 py-4 bg-indigo-600 text-white rounded-xl font-bold text-lg hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all hover:-translate-y-1 ${!videoUrl ? 'pointer-events-none opacity-50' : ''}`}
        >
          <Download size={20} />
          Download {format.ext.toUpperCase()}
        </a>
        
        <button 
          onClick={onReset}
          className="flex items-center gap-2 px-8 py-4 bg-white text-gray-700 border border-gray-200 rounded-xl font-semibold hover:bg-gray-50 hover:border-gray-300 transition-all"
        >
          <RefreshCw size={20} />
          Convert Another
        </button>
      </div>
      
      <p className="text-center text-sm text-gray-400 mt-8">
        Format: {format.mime} (Compatible with Chrome, Edge, and most players).
      </p>
    </div>
  );
};