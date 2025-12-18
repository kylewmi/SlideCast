import React from 'react';
import { Loader2 } from 'lucide-react';

interface StepGeneratingProps {
  progress: number;
}

export const StepGenerating: React.FC<StepGeneratingProps> = ({ progress }) => {
  return (
    <div className="w-full max-w-lg mx-auto mt-20 text-center animate-fade-in">
      <div className="relative w-24 h-24 mx-auto mb-8">
         <div className="absolute inset-0 border-4 border-indigo-100 rounded-full"></div>
         <div 
            className="absolute inset-0 border-4 border-indigo-600 rounded-full border-t-transparent animate-spin"
            style={{ animationDuration: '1.5s' }}
         ></div>
         <div className="absolute inset-0 flex items-center justify-center font-bold text-indigo-600 text-xl">
            {progress}%
         </div>
      </div>
      
      <h2 className="text-2xl font-bold text-gray-900 mb-2">Creating your video...</h2>
      <p className="text-gray-500 mb-8">
        We are stitching your slides together. <br/>
        Please keep this tab open.
      </p>

      <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
        <div 
          className="bg-indigo-600 h-full rounded-full transition-all duration-300 ease-out"
          style={{ width: `${progress}%` }}
        ></div>
      </div>
      
      <div className="mt-8 flex justify-center gap-8 text-sm text-gray-400">
        <div className="flex items-center gap-2">
           <span className={`w-2 h-2 rounded-full ${progress > 10 ? 'bg-indigo-500' : 'bg-gray-300'}`}></span>
           Parsing
        </div>
        <div className="flex items-center gap-2">
           <span className={`w-2 h-2 rounded-full ${progress > 40 ? 'bg-indigo-500' : 'bg-gray-300'}`}></span>
           Rendering
        </div>
        <div className="flex items-center gap-2">
           <span className={`w-2 h-2 rounded-full ${progress > 80 ? 'bg-indigo-500' : 'bg-gray-300'}`}></span>
           Encoding
        </div>
      </div>
    </div>
  );
};
