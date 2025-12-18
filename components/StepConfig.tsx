import React, { useState } from 'react';
import { SlideData, SlideDuration } from '../types';
import { DURATION_OPTIONS } from '../constants';
import { Clock, Film, PlayCircle, AlertCircle } from 'lucide-react';

interface StepConfigProps {
  slides: SlideData[];
  onGenerate: (duration: number) => void;
  fileName: string;
}

export const StepConfig: React.FC<StepConfigProps> = ({ slides, onGenerate, fileName }) => {
  const [selectedDuration, setSelectedDuration] = useState<number>(SlideDuration.MEDIUM);
  const isPDF = fileName.toLowerCase().endsWith('.pdf');

  return (
    <div className="w-full max-w-5xl mx-auto mt-8 animate-fade-in">
      <div className="flex flex-col md:flex-row gap-8">
        
        {/* Left: Preview Grid */}
        <div className="flex-1">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Detected Slides ({slides.length})</h3>
            <span className="text-sm text-gray-500 truncate max-w-[200px]">{fileName}</span>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
            {slides.map((slide, index) => (
              <div key={slide.id} className="relative group aspect-video bg-gray-100 rounded-lg overflow-hidden border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                
                {slide.backgroundImage ? (
                  <img 
                    src={slide.backgroundImage} 
                    alt={slide.title} 
                    className="w-full h-full object-contain bg-white"
                  />
                ) : (
                  <div 
                    className="w-full h-full flex items-center justify-center p-4 text-center"
                    style={{ backgroundColor: slide.color }}
                  >
                    <div>
                      <p className="text-white font-bold text-sm md:text-lg mb-1 line-clamp-2">{slide.title}</p>
                      <p className="text-white/80 text-xs line-clamp-3">{slide.content}</p>
                    </div>
                  </div>
                )}
                
                <div className="absolute bottom-2 right-2 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded-full backdrop-blur-sm">
                   Page {index + 1}
                </div>
              </div>
            ))}
          </div>

          {!isPDF && (
            <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2 text-sm text-amber-800">
              <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
              <p>
                <strong>Note for PPTX files:</strong> We currently extract text only. Original layouts and images are not fully preserved in the browser MVP. For perfect visual fidelity, please upload a PDF.
              </p>
            </div>
          )}
        </div>

        {/* Right: Settings Panel */}
        <div className="w-full md:w-80 flex-shrink-0">
          <div className="bg-white rounded-2xl shadow-xl shadow-gray-200/50 border border-gray-100 p-6 sticky top-24">
            <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
              <Film className="text-indigo-600" size={20} />
              Video Settings
            </h3>

            <div className="mb-8">
              <label className="text-sm font-semibold text-gray-700 mb-3 block flex items-center gap-2">
                <Clock size={16} /> Duration per Slide
              </label>
              <div className="space-y-3">
                {DURATION_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setSelectedDuration(option.value)}
                    className={`w-full text-left p-3 rounded-xl border-2 transition-all duration-200 ${
                      selectedDuration === option.value
                        ? 'border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600'
                        : 'border-gray-200 hover:border-indigo-300 hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex justify-between items-center mb-1">
                      <span className={`font-semibold ${selectedDuration === option.value ? 'text-indigo-900' : 'text-gray-900'}`}>
                        {option.label}
                      </span>
                      {selectedDuration === option.value && (
                        <div className="w-2 h-2 rounded-full bg-indigo-600"></div>
                      )}
                    </div>
                    <p className="text-xs text-gray-500">{option.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-6 border-t border-gray-100">
              <div className="flex justify-between text-sm text-gray-600 mb-6">
                <span>Total Est. Time:</span>
                <span className="font-bold text-gray-900">
                  {((slides.length * selectedDuration) / 1000).toFixed(0)} Seconds
                </span>
              </div>
              
              <button
                onClick={() => onGenerate(selectedDuration)}
                className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-lg shadow-lg shadow-indigo-200 transition-all hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2"
              >
                <PlayCircle size={20} />
                Generate Video
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};