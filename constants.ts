
import { SlideDuration, AudioStyle } from "./types";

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

export const AUDIO_PRESETS = [
  { 
    id: AudioStyle.AMBIENT, 
    label: 'Ambient Light', 
    desc: 'Atmospheric, weak melody, pad texture. Teaching & Knowledge.',
    color: 'bg-blue-50 border-blue-200 text-blue-700'
  },
  { 
    id: AudioStyle.PIANO, 
    label: 'Minimal Piano', 
    desc: 'Steady rhythm, sparse notes. General demos.',
    color: 'bg-slate-50 border-slate-200 text-slate-700'
  },
  { 
    id: AudioStyle.CORPORATE, 
    label: 'Soft Corporate', 
    desc: 'Gentle, positive, non-intrusive. Product & Business.',
    color: 'bg-orange-50 border-orange-200 text-orange-700'
  },
  { 
    id: AudioStyle.ACOUSTIC, 
    label: 'Light Acoustic', 
    desc: 'Warm, cheerful, guitar-like. Showcase & Promo.',
    color: 'bg-emerald-50 border-emerald-200 text-emerald-700'
  }
];
