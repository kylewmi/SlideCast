
import React, { useState, useRef } from 'react';
import { SlideData, SlideDuration, AudioConfig, AudioSourceType, AudioStyle } from '../types';
import { DURATION_OPTIONS, AUDIO_PRESETS } from '../constants';
import { Film, Music, Upload, Volume2, Play, Pause, AlertCircle, Video } from 'lucide-react';
import { createSynthesizedAudioBuffer } from '../services/audioSynthesizer';

interface StepConfigProps {
  slides: SlideData[];
  onGenerate: (duration: number, audioConfig: AudioConfig) => void;
  fileName: string;
}

export const StepConfig: React.FC<StepConfigProps> = ({ slides, onGenerate, fileName }) => {
  const [selectedDuration, setSelectedDuration] = useState<number>(SlideDuration.MEDIUM);
  const isPDF = fileName.toLowerCase().endsWith('.pdf');

  // Audio State
  // Requirement: Default to NONE (User must opt-in)
  const [audioType, setAudioType] = useState<AudioSourceType>(AudioSourceType.NONE);
  const [selectedPreset, setSelectedPreset] = useState<AudioStyle>(AudioStyle.AMBIENT);
  const [customFile, setCustomFile] = useState<File | null>(null);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  
  // Audio Preview Refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);

  const handleStopPreview = () => {
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.stop();
      } catch (e) { /* ignore */ }
      sourceNodeRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    setIsPlayingPreview(false);
  };

  const handlePreview = async (style?: AudioStyle, file?: File) => {
    // Stop existing playback
    handleStopPreview();

    // If clicking same button to toggle off (logic handled in UI, this just plays)
    setIsPlayingPreview(true);

    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      audioCtxRef.current = ctx;

      let buffer: AudioBuffer | null = null;

      if (file) {
        const arrayBuffer = await file.arrayBuffer();
        buffer = await ctx.decodeAudioData(arrayBuffer);
      } else if (style) {
        buffer = await createSynthesizedAudioBuffer(ctx, style);
      }

      if (buffer) {
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        // Preview volume slightly higher (0.5) so user can hear it clearly, 
        // but final generation uses 0.15 (15%)
        const gain = ctx.createGain();
        gain.gain.value = 0.5; 
        
        source.connect(gain);
        gain.connect(ctx.destination);
        
        source.start();
        sourceNodeRef.current = source;
      }
    } catch (e) {
      console.error("Preview failed", e);
      setIsPlayingPreview(false);
    }
  };

  const handleGenerateClick = () => {
    handleStopPreview();
    onGenerate(selectedDuration, {
      type: audioType,
      style: audioType === AudioSourceType.PRESET ? selectedPreset : undefined,
      file: audioType === AudioSourceType.CUSTOM && customFile ? customFile : undefined,
      // Requirement: Default volume fixed at 15%-20%
      volume: 0.15 
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setCustomFile(e.target.files[0]);
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto mt-8 animate-fade-in pb-24">
      <div className="flex flex-col lg:flex-row gap-8">
        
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
        <div className="w-full lg:w-96 flex-shrink-0 space-y-6">
          
          {/* Video Duration Settings */}
          <div className="bg-white rounded-2xl shadow-lg shadow-gray-200/50 border border-gray-100 p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Film className="text-indigo-600" size={18} />
              Video Settings
            </h3>
            
            <label className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-3 block">
              Slide Duration
            </label>
            <div className="space-y-2">
              {DURATION_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  onClick={() => setSelectedDuration(option.value)}
                  className={`w-full text-left p-3 rounded-xl border transition-all duration-200 ${
                    selectedDuration === option.value
                      ? 'border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600'
                      : 'border-gray-200 hover:border-indigo-300 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex justify-between items-center mb-1">
                    <span className={`font-semibold text-sm ${selectedDuration === option.value ? 'text-indigo-900' : 'text-gray-900'}`}>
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

          {/* Audio Settings */}
          <div className="bg-white rounded-2xl shadow-lg shadow-gray-200/50 border border-gray-100 p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Music className="text-indigo-600" size={18} />
              Background Music
            </h3>

            {/* Audio Type Toggle */}
            <div className="flex p-1 bg-gray-100 rounded-lg mb-4">
              {[
                { type: AudioSourceType.NONE, label: 'No Music' },
                { type: AudioSourceType.PRESET, label: 'Presets' },
                { type: AudioSourceType.CUSTOM, label: 'Upload' }
              ].map((opt) => (
                <button
                  key={opt.type}
                  onClick={() => {
                    handleStopPreview();
                    setAudioType(opt.type);
                  }}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all ${
                    audioType === opt.type
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Preset Options */}
            {audioType === AudioSourceType.PRESET && (
              <div className="grid grid-cols-1 gap-2 animate-fade-in">
                {AUDIO_PRESETS.map((preset) => (
                  <div 
                    key={preset.id}
                    className={`relative p-3 rounded-lg border cursor-pointer transition-all ${
                      selectedPreset === preset.id 
                        ? `${preset.color} ring-1 ring-offset-0` 
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                    onClick={() => {
                      setSelectedPreset(preset.id);
                      handleStopPreview();
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <p className="font-semibold text-sm">{preset.label}</p>
                        <p className="text-[10px] opacity-80 mt-0.5">{preset.desc}</p>
                      </div>
                      
                      {selectedPreset === preset.id && (
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isPlayingPreview) handleStopPreview();
                            else handlePreview(preset.id);
                          }}
                          className="w-8 h-8 rounded-full bg-white/50 hover:bg-white flex items-center justify-center transition-colors ml-2 flex-shrink-0"
                          title="Preview Audio"
                        >
                          {isPlayingPreview ? <Pause size={14} /> : <Play size={14} />}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Custom Upload */}
            {audioType === AudioSourceType.CUSTOM && (
              <div className="animate-fade-in">
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 flex flex-col items-center justify-center bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer relative mb-3">
                  <input 
                    type="file" 
                    accept="audio/mp3,audio/wav,audio/mpeg"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    onChange={handleFileChange}
                    onClick={(e) => (e.target as HTMLInputElement).value = ''}
                  />
                  <Upload className="text-gray-400 mb-2" size={24} />
                  <p className="text-sm text-gray-600 font-medium">Click to upload audio</p>
                  <p className="text-xs text-gray-400 mt-1">MP3, WAV</p>
                </div>

                {customFile && (
                  <div className="flex items-center justify-between p-3 bg-indigo-50 border border-indigo-100 rounded-lg">
                    <div className="flex items-center gap-2 overflow-hidden">
                      <Volume2 size={16} className="text-indigo-600 flex-shrink-0" />
                      <span className="text-sm text-indigo-900 truncate max-w-[150px]">{customFile.name}</span>
                    </div>
                    <button 
                      onClick={() => {
                         if (isPlayingPreview) handleStopPreview();
                         else handlePreview(undefined, customFile);
                      }}
                      className="text-indigo-600 hover:text-indigo-800 p-1"
                    >
                      {isPlayingPreview ? <Pause size={16} /> : <Play size={16} />}
                    </button>
                  </div>
                )}
              </div>
            )}
            
            <p className="text-[10px] text-gray-400 text-center mt-2">
              Music will automatically fade out at the end.
            </p>
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-10">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
           <div className="text-sm text-gray-500">
             Estimated length: <span className="font-medium text-gray-900">{slides.length * (selectedDuration / 1000)} seconds</span>
           </div>
           
           <button
             onClick={handleGenerateClick}
             className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3 rounded-xl font-bold transition-all hover:scale-105 shadow-lg shadow-indigo-200"
           >
             <Video size={20} />
             Generate Video
           </button>
        </div>
      </div>
    </div>
  );
};
