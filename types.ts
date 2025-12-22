
export enum AppStep {
  UPLOAD = 'UPLOAD',
  CONFIG = 'CONFIG',
  GENERATING = 'GENERATING',
  RESULT = 'RESULT'
}

export enum SlideDuration {
  SHORT = 1000,
  MEDIUM = 3000,
  LONG = 5000
}

export enum AudioSourceType {
  NONE = 'NONE',
  PRESET = 'PRESET',
  CUSTOM = 'CUSTOM'
}

export enum AudioStyle {
  AMBIENT = 'AMBIENT',
  PIANO = 'PIANO',
  CORPORATE = 'CORPORATE',
  ACOUSTIC = 'ACOUSTIC'
}

export interface AudioConfig {
  type: AudioSourceType;
  style?: AudioStyle;
  file?: File;
  volume: number; // 0.0 to 1.0
}

export interface SlideData {
  id: string;
  title: string;
  content: string;
  color: string;
  backgroundImage?: string; // Data URL for the slide image (used for PDFs)
}

export interface GenerationConfig {
  durationPerSlide: number;
}
