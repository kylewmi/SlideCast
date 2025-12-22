
import React, { useState, useCallback } from 'react';
import { AppStep, SlideData, AudioConfig } from './types';
import { Header } from './components/Header';
import { StepUpload } from './components/StepUpload';
import { StepConfig } from './components/StepConfig';
import { StepGenerating } from './components/StepGenerating';
import { StepResult } from './components/StepResult';
import { parsePresentationFile } from './services/mockParser';
import { generateVideoFromSlides } from './services/videoGenerator';

const App: React.FC = () => {
  const [currentStep, setCurrentStep] = useState<AppStep>(AppStep.UPLOAD);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [slides, setSlides] = useState<SlideData[]>([]);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoFormat, setVideoFormat] = useState<{ ext: string; mime: string }>({ ext: 'webm', mime: 'video/webm' });

  const handleFileSelect = useCallback(async (selectedFile: File) => {
    setIsAnalyzing(true);
    setFile(selectedFile);
    
    try {
      // Simulate backend parsing
      const extractedSlides = await parsePresentationFile(selectedFile);
      setSlides(extractedSlides);
      setIsAnalyzing(false);
      setCurrentStep(AppStep.CONFIG);
    } catch (error) {
      console.error("Error parsing file", error);
      setIsAnalyzing(false);
      alert("Failed to analyze file. Please try again.");
    }
  }, []);

  const handleGenerateVideo = useCallback(async (durationPerSlide: number, audioConfig: AudioConfig) => {
    setCurrentStep(AppStep.GENERATING);
    setGenerationProgress(0);

    try {
      // Small delay to let UI transition
      await new Promise(r => setTimeout(r, 500));
      
      const blob = await generateVideoFromSlides(
        slides, 
        durationPerSlide, 
        audioConfig,
        (progress) => setGenerationProgress(progress)
      );

      // Determine correct extension based on MIME type returned by browser
      const isMp4 = blob.type.includes('mp4');
      setVideoFormat({
        ext: isMp4 ? 'mp4' : 'webm',
        mime: blob.type
      });

      const url = URL.createObjectURL(blob);
      setVideoUrl(url);
      setCurrentStep(AppStep.RESULT);
    } catch (error) {
      console.error("Error generating video", error);
      alert("Error generating video. Please try again.");
      setCurrentStep(AppStep.CONFIG);
    }
  }, [slides]);

  const handleReset = useCallback(() => {
    if (videoUrl) {
      URL.revokeObjectURL(videoUrl);
    }
    setFile(null);
    setSlides([]);
    setVideoUrl(null);
    setCurrentStep(AppStep.UPLOAD);
    setGenerationProgress(0);
  }, [videoUrl]);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      <Header />
      
      <main className="flex-1 px-4 pb-12 w-full">
        {currentStep === AppStep.UPLOAD && (
          <StepUpload onFileSelect={handleFileSelect} isAnalyzing={isAnalyzing} />
        )}

        {currentStep === AppStep.CONFIG && file && (
          <StepConfig slides={slides} onGenerate={handleGenerateVideo} fileName={file.name} />
        )}

        {currentStep === AppStep.GENERATING && (
          <StepGenerating progress={generationProgress} />
        )}

        {currentStep === AppStep.RESULT && (
          <StepResult 
            videoUrl={videoUrl} 
            format={videoFormat} 
            onReset={handleReset} 
          />
        )}
      </main>

      {/* Footer */}
      <footer className="py-6 text-center text-gray-400 text-sm">
        <p>&copy; {new Date().getFullYear()} SlideCast MVP. All processing happens in your browser.</p>
      </footer>
    </div>
  );
};

export default App;
