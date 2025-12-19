import { SlideData } from "../types";

/**
 * Generates a video Blob from slide data using HTML5 Canvas and MediaRecorder.
 * Supports drawing background images (from PDF) or text layouts (from PPTX).
 */
export const generateVideoFromSlides = async (
  slides: SlideData[],
  durationPerSlideMs: number,
  onProgress: (progress: number) => void
): Promise<Blob> => {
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

    const stream = canvas.captureStream(30); // 30 FPS
    
    // Priority list for MIME types, preferring MP4 (H.264)
    const mimeTypes = [
      'video/mp4;codecs=avc1.4d002a', // H.264 High Profile
      'video/mp4;codecs=avc1.42E01E', // H.264 Main Profile
      'video/mp4',                    // Generic MP4 container
      'video/webm;codecs=vp9',        // WebM High Quality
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

    // Fallback if nothing found (should rarely happen in modern browsers)
    if (!selectedMimeType) {
      selectedMimeType = 'video/webm';
    }

    console.log(`Using MIME type: ${selectedMimeType}`);

    const options: MediaRecorderOptions = {
      mimeType: selectedMimeType,
      videoBitsPerSecond: 25000000 // 25 Mbps for 4K
    };

    let mediaRecorder: MediaRecorder;
    try {
      mediaRecorder = new MediaRecorder(stream, options);
    } catch (e) {
      console.warn("Failed to create MediaRecorder with preferred options, falling back to default.", e);
      mediaRecorder = new MediaRecorder(stream);
    }

    const chunks: Blob[] = [];
    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    mediaRecorder.onstop = () => {
      // Create blob with the actual MIME type used
      const blob = new Blob(chunks, { type: mediaRecorder.mimeType || selectedMimeType });
      resolve(blob);
    };

    mediaRecorder.start();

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
        // Calculate aspect ratio fit (contain)
        const scale = Math.min(canvas.width / bgImage.width, canvas.height / bgImage.height);
        const x = (canvas.width / 2) - (bgImage.width / 2) * scale;
        const y = (canvas.height / 2) - (bgImage.height / 2) * scale;
        
        ctx.fillStyle = '#ffffff'; // White background for PDF pages usually looks better
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Enable high quality image smoothing
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        
        ctx.drawImage(bgImage, x, y, bgImage.width * scale, bgImage.height * scale);
      } else {
        // --- Text Mode (PPTX) ---
        // Scaled up fonts for 4K (roughly double the 1080p sizes)
        ctx.fillStyle = slide.color;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Title (1080p: 90px -> 4K: 180px)
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 180px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        // Wrap text logic would be good here, but for MVP simple truncation or small font
        const titleText = slide.title.length > 30 ? slide.title.substring(0, 30) + "..." : slide.title;
        // Offset doubled from 80 to 160
        ctx.fillText(titleText, canvas.width / 2, canvas.height / 2 - 160);

        // Content (1080p: 48px -> 4K: 96px)
        ctx.font = 'normal 96px Inter, sans-serif';
        const contentText = slide.content.length > 100 ? slide.content.substring(0, 100) + "..." : slide.content;
        // Offset doubled from 80 to 160
        ctx.fillText(contentText, canvas.width / 2, canvas.height / 2 + 160);

        // Footer (1080p: 30px -> 4K: 60px)
        ctx.font = 'normal 60px Inter, sans-serif';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        // Offset doubled from 60 to 120
        ctx.fillText('Generated by SlideCast', canvas.width / 2, canvas.height - 120);
      }

      // --- Watermark (Applied to both PDF and PPTX modes) ---
      ctx.save();
      // Font configuration for 4K resolution
      ctx.font = 'bold 80px Inter, sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)'; // White, 90% opacity
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      
      // Shadow/Stroke for visibility on light/white backgrounds
      ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetX = 4;
      ctx.shadowOffsetY = 4;
      
      // Position bottom right with padding
      const paddingX = 80;
      const paddingY = 80;
      ctx.fillText('@kylewmi', canvas.width - paddingX, canvas.height - paddingY);
      
      ctx.restore();
    };

    const processNextSlide = (images: Map<string, HTMLImageElement>) => {
      if (currentSlideIndex >= slides.length) {
        mediaRecorder.stop();
        return;
      }

      drawSlide(slides[currentSlideIndex], images);
      
      // Update progress bar
      const progress = Math.round(((currentSlideIndex) / slides.length) * 100);
      onProgress(progress);

      const REC_DURATION = durationPerSlideMs; 

      setTimeout(() => {
        currentSlideIndex++;
        processNextSlide(images);
      }, REC_DURATION);
    };

    // Start
    loadImages().then((images) => {
      processNextSlide(images);
    });
  });
};