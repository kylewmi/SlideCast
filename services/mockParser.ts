import { SlideData } from "../types";
import { SLIDE_COLORS } from "../constants";
import JSZip from "jszip";
import * as pdfjsLib from "pdfjs-dist";

// Initialize PDF.js safely
// In some environments, pdfjsLib is the default export, in others it's the namespace.
const pdf: any = (pdfjsLib as any).default || pdfjsLib;

// DYNAMIC VERSIONING:
// Detect the version of the loaded API to ensure we fetch the matching Worker.
const pdfVersion = pdf.version || '3.11.174';
const majorVersion = parseInt(pdfVersion.split('.')[0] || '3', 10);

// Safely set worker source if possible
try {
  if (pdf && pdf.GlobalWorkerOptions) {
    // Version 3.x uses .min.js
    // Version 4.x and 5.x (modern) use .mjs for the worker in the build folder
    // This fixes "Failed to fetch dynamically imported module" errors on newer versions
    const workerExt = majorVersion >= 4 ? 'mjs' : 'min.js';
    
    // Use jsDelivr to fetch the worker that matches the npm version exactly
    pdf.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfVersion}/build/pdf.worker.${workerExt}`;
  }
} catch (e) {
  console.warn("Failed to set PDF.js worker source. PDF parsing might fail.", e);
}

/**
 * Main parser entry point.
 * Routes to specific parsers based on file extension.
 */
export const parsePresentationFile = async (file: File): Promise<SlideData[]> => {
  const extension = file.name.split('.').pop()?.toLowerCase();

  try {
    if (extension === 'pdf') {
      return await parsePDF(file);
    } else if (extension === 'pptx') {
      return await parsePPTX(file);
    } else {
      console.warn("Legacy PPT or unknown format, falling back to mock.");
      return generateMockSlides(file);
    }
  } catch (e) {
    console.error("Parsing failed", e);
    throw new Error("Failed to parse file: " + (e instanceof Error ? e.message : String(e)));
  }
};

/**
 * Parses PDF files using PDF.js
 * Renders each page to a canvas and saves as an image.
 */
const parsePDF = async (file: File): Promise<SlideData[]> => {
  if (!pdf) {
    throw new Error("PDF.js library not initialized correctly.");
  }

  const arrayBuffer = await file.arrayBuffer();
  
  // Use standard font loading for better rendering
  const loadingTask = pdf.getDocument({ 
    data: arrayBuffer,
    // Use the dynamic version for CMaps as well
    cMapUrl: `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfVersion}/cmaps/`,
    cMapPacked: true,
  });
  
  const pdfDoc = await loadingTask.promise;
  const slides: SlideData[] = [];

  for (let i = 1; i <= pdfDoc.numPages; i++) {
    const page = await pdfDoc.getPage(i);
    
    // Calculate scale to fit 3840px width (4K UHD)
    // This ensures text remains crisp when rendered onto the 4K video canvas
    const unscaledViewport = page.getViewport({ scale: 1 });
    const targetWidth = 3840;
    const scale = targetWidth / unscaledViewport.width;
    
    const viewport = page.getViewport({ scale: scale });
    
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    canvas.height = viewport.height;
    canvas.width = viewport.width;

    if (context) {
      await page.render({
        canvasContext: context,
        viewport: viewport
      }).promise;

      slides.push({
        id: `pdf-page-${i}`,
        title: `Page ${i}`,
        content: '', // PDF content is visual
        color: '#ffffff',
        // Use higher JPEG quality (0.95) for better visual fidelity at 4K
        backgroundImage: canvas.toDataURL('image/jpeg', 0.95)
      });
    }
  }

  return slides;
};

/**
 * Parses PPTX files using JSZip.
 * Extracts slide count and text content.
 * Note: Does not render PPTX visual layout (complex), relies on text extraction.
 */
const parsePPTX = async (file: File): Promise<SlideData[]> => {
  const zip = await JSZip.loadAsync(file);
  const slides: SlideData[] = [];
  
  // 1. Find all slide files in ppt/slides/slideX.xml
  const slideFiles = Object.keys(zip.files).filter(fileName => 
    fileName.match(/ppt\/slides\/slide\d+\.xml/)
  );

  // Sort them naturally (slide1, slide2, slide10...)
  slideFiles.sort((a, b) => {
    const numA = parseInt(a.match(/slide(\d+)\.xml/)?.[1] || "0");
    const numB = parseInt(b.match(/slide(\d+)\.xml/)?.[1] || "0");
    return numA - numB;
  });

  const parser = new DOMParser();

  for (let i = 0; i < slideFiles.length; i++) {
    const fileName = slideFiles[i];
    const xmlStr = await zip.files[fileName].async("string");
    const xmlDoc = parser.parseFromString(xmlStr, "text/xml");

    // Extract all text <a:t> tags
    // Some parsers might ignore namespace prefixes or handle them differently
    let textNodes = xmlDoc.getElementsByTagName("a:t");
    if (textNodes.length === 0) {
      textNodes = xmlDoc.getElementsByTagName("t");
    }

    let fullText = "";
    for (let j = 0; j < textNodes.length; j++) {
      fullText += textNodes[j].textContent + " ";
    }
    
    // Clean up text
    fullText = fullText.trim();
    
    // Try to guess a title (first meaningful line)
    const words = fullText.split(' ');
    // Simple heuristic: First 6 words are title, rest is content
    const title = words.slice(0, 6).join(' ') + (words.length > 6 ? '...' : '');
    const content = words.slice(6).join(' ');

    slides.push({
      id: `pptx-slide-${i}`,
      title: title || `Slide ${i + 1}`,
      content: content || "No text content detected",
      color: SLIDE_COLORS[i % SLIDE_COLORS.length]
    });
  }

  // If the parsing found no slides (unlikely for valid pptx), fallback
  if (slides.length === 0) {
    throw new Error("No slides found in PPTX");
  }

  return slides;
};

/**
 * Fallback generator for unsupported formats or testing
 */
const generateMockSlides = (file: File): SlideData[] => {
  const slides: SlideData[] = [];
  for (let i = 0; i < 5; i++) {
    slides.push({
      id: `mock-${i}`,
      title: `Slide ${i + 1}`,
      content: i === 0 ? file.name : "Preview not available for this file type.",
      color: SLIDE_COLORS[i % SLIDE_COLORS.length]
    });
  }
  return slides;
};