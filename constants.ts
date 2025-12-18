import { SlideDuration } from "./types";

export const DURATION_OPTIONS = [
  { label: '1 Second', value: SlideDuration.SHORT, desc: 'Fast paced, good for skimming' },
  { label: '3 Seconds', value: SlideDuration.MEDIUM, desc: 'Standard presentation speed' },
  { label: '5 Seconds', value: SlideDuration.LONG, desc: 'Detailed slides, plenty of reading time' },
];

export const ALLOWED_EXTENSIONS = ['.pptx', '.ppt', '.pdf'];

// Mock colors for generated slides
export const SLIDE_COLORS = [
  '#4f46e5', // indigo
  '#0891b2', // cyan
  '#be123c', // rose
  '#b45309', // amber
  '#15803d', // green
  '#7e22ce', // purple
];
