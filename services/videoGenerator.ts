
import { SlideData, AudioConfig, AudioSourceType } from "../types";
import { createSynthesizedAudioBuffer } from "./audioSynthesizer";

/**
 * Generates a video Blob from slide data using HTML5 Canvas and MediaRecorder.
 * Supports drawing background images (from PDF) or text layouts (from PPTX).
 */
export const generateVideoFromSlides = async (
  slides: SlideData[],
  durationPerSlideMs: number,
  audioConfig: AudioConfig | null,
  onProgress: (progress: number) => void
): Promise<Blob> => {
  // 1. Setup Audio Context
  // Requirement: Enforce 44.1kHz sample rate for platform compatibility (X/Twitter)
  const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({
    sampleRate: 44100
  });
  
  const audioDestination = audioCtx.createMediaStreamDestination();
  // Requirement: Enforce Stereo channels
  audioDestination.channelCount = 2; 

  let audioBuffer: AudioBuffer | null = null;

  // 2. Prepare Audio Buffer (if needed)
  if (audioConfig && audioConfig.type !== AudioSourceType.NONE) {
    try {
      if (audioConfig.type === AudioSourceType.CUSTOM && audioConfig.file) {
        // Decode uploaded file
        // Note: decodeAudioData automatically resamples to the context's sampleRate (44.1kHz)
        const arrayBuffer = await audioConfig.file.arrayBuffer();
        audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
      } else if (audioConfig.type === AudioSourceType.PRESET && audioConfig.style) {
        // Synthesize preset
        audioBuffer = await createSynthesizedAudioBuffer(audioCtx, audioConfig.style);
      }
    } catch (e) {
      console.warn("Failed to prepare audio", e);
    }
  }

  // 3. Setup Canvas and Video Stream
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    // Set 4K Ultra HD resolution
    canvas.width = 3840; 
    canvas.height = 2160;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      reject(new Error("Could not create canvas context"));
      return;
    }

    const videoStream = canvas.captureStream(30); // 30 FPS
    
    // 4. Merge Streams (Video + Audio)
    const combinedStream = new MediaStream([
      ...videoStream.getVideoTracks(),
      ...audioDestination.stream.getAudioTracks()
    ]);

    // Priority list for MIME types
    // Requirement: Prioritize AAC (mp4a.40.2) and H.264 (avc1) for maximum compatibility
    const mimeTypes = [
      'video/mp4;codecs="avc1.42E01E, mp4a.40.2"', // H.264 Main + AAC LC
      'video/mp4;codecs="avc1.640028, mp4a.40.2"', // H.264 High + AAC LC
      'video/mp4;codecs="avc1.4d002a, mp4a.40.2"', // H.264 High + AAC LC (Alt)
      'video/mp4;codecs=avc1.4d002a', 
      'video/mp4;codecs=avc1.42E01E', 
      'video/mp4',                    
      'video/webm;codecs=vp9',        
      'video/webm;codecs=vp8',
      'video/webm'
    ];

    let selectedMimeType = '';
    for (const type of mimeTypes) {
      if (MediaRecorder.isTypeSupported(type)) {
        selectedMimeType = type;
        break;
      }
    }
    if (!selectedMimeType) selectedMimeType = 'video/webm';

    console.log(`Using MIME type: ${selectedMimeType}`);

    const options: MediaRecorderOptions = {
      mimeType: selectedMimeType,
      videoBitsPerSecond: 25000000, // 25 Mbps for 4K
      audioBitsPerSecond: 128000    // 128 kbps (AAC Standard)
    };

    let mediaRecorder: MediaRecorder;
    try {
      mediaRecorder = new MediaRecorder(combinedStream, options);
    } catch (e) {
      console.warn("Failed to create MediaRecorder with preferred options, falling back to default.", e);
      mediaRecorder = new MediaRecorder(combinedStream);
    }

    const chunks: Blob[] = [];
    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    mediaRecorder.onstop = () => {
      // Close audio context to free resources
      audioCtx.close();
      const blob = new Blob(chunks, { type: mediaRecorder.mimeType || selectedMimeType });
      resolve(blob);
    };

    // 5. Start Recording and Audio Playback
    mediaRecorder.start();

    // Calculate total duration
    const totalDurationMs = slides.length * durationPerSlideMs;
    const totalDurationSec = totalDurationMs / 1000;

    // Start Audio Node
    if (audioBuffer) {
      const source = audioCtx.createBufferSource();
      source.buffer = audioBuffer;
      source.loop = true; // Loop the music

      // Gain Node for Volume and Fade Out
      const gainNode = audioCtx.createGain();
      gainNode.gain.value = audioConfig?.volume || 0.5;
      
      source.connect(gainNode);
      gainNode.connect(audioDestination);
      
      source.start(0);

      // Schedule Fade Out (last 2 seconds)
      const fadeDuration = 2; 
      const fadeStartTime = Math.max(0, totalDurationSec - fadeDuration);
      
      gainNode.gain.setValueAtTime(audioConfig?.volume || 0.5, audioCtx.currentTime + fadeStartTime);
      gainNode.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + totalDurationSec);
    }

    let currentSlideIndex = 0;
    
    // Pre-load images if they exist
    const loadImages = async () => {
      const imageMap = new Map<string, HTMLImageElement>();
      
      const imagePromises = slides.map(slide => {
        if (slide.backgroundImage) {
          return new Promise<void>((resolveImg, rejectImg) => {
            const img = new Image();
            img.onload = () => {
              imageMap.set(slide.id, img);
              resolveImg();
            };
            img.onerror = () => {
              console.warn(`Failed to load image for slide ${slide.id}`);
              resolveImg(); // Continue anyway
            };
            img.src = slide.backgroundImage!;
          });
        }
        return Promise.resolve();
      });

      await Promise.all(imagePromises);
      return imageMap;
    };

    const drawSlide = (slide: SlideData, images: Map<string, HTMLImageElement>) => {
      // Clear canvas
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const bgImage = images.get(slide.id);

      if (bgImage) {
        // --- Visual Mode (PDF) ---
        const scale = Math.min(canvas.width / bgImage.width, canvas.height / bgImage.height);
        const x = (canvas.width / 2) - (bgImage.width / 2) * scale;
        const y = (canvas.height / 2) - (bgImage.height / 2) * scale;
        
        ctx.fillStyle = '#ffffff'; 
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        
        ctx.drawImage(bgImage, x, y, bgImage.width * scale, bgImage.height * scale);
      } else {
        // --- Text Mode (PPTX) ---
        ctx.fillStyle = slide.color;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 180px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        const titleText = slide.title.length > 30 ? slide.title.substring(0, 30) + "..." : slide.title;
        ctx.fillText(titleText, canvas.width / 2, canvas.height / 2 - 160);

        ctx.font = 'normal 96px Inter, sans-serif';
        const contentText = slide.content.length > 100 ? slide.content.substring(0, 100) + "..." : slide.content;
        ctx.fillText(contentText, canvas.width / 2, canvas.height / 2 + 160);

        ctx.font = 'normal 60px Inter, sans-serif';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.fillText('Generated by SlideCast', canvas.width / 2, canvas.height - 120);
      }

      // --- Watermark ---
      ctx.save();
      // Reduced font size slightly to accommodate longer text
      ctx.font = 'bold 60px Inter, sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)'; 
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetX = 4;
      ctx.shadowOffsetY = 4;
      
      const paddingX = 80;
      const paddingY = 80;
      ctx.fillText('via SlideCast | @kylewmi', canvas.width - paddingX, canvas.height - paddingY);
      ctx.restore();
    };

    const processNextSlide = (images: Map<string, HTMLImageElement>) => {
      if (currentSlideIndex >= slides.length) {
        mediaRecorder.stop();
        return;
      }

      drawSlide(slides[currentSlideIndex], images);
      
      const progress = Math.round(((currentSlideIndex) / slides.length) * 100);
      onProgress(progress);

      const REC_DURATION = durationPerSlideMs; 

      setTimeout(() => {
        currentSlideIndex++;
        processNextSlide(images);
      }, REC_DURATION);
    };

    loadImages().then((images) => {
      processNextSlide(images);
    });
  });
};
