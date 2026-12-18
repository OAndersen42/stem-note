export interface RoutePoint {
  lat: number;
  lon: number;
  ele: number;
  time: Date | null;
  cumDist: number; // km from start
}

export interface EventRecord {
  id: string;
  type: 'hill' | 'feed' | 'sprint' | 'custom' | 'cobble' | 'neutral';
  startKm: number;
  endKm: number | null;
  label: string;
  gainM?: number;
  avgGrad?: number;
  score?: number;
  category?: string | null;
  customColor?: RowColor;
  komFinish?: boolean;
  editable: boolean;
}

export type Hill = EventRecord & {
  type: 'hill';
  gainM: number;
  avgGrad: number;
  score: number;
  category: string | null;
};

export interface HillConfig {
  minScore: number;
}

export interface RowColor {
  bg: string;
  text: string;
}

export interface NoteSettings {
  showGain: boolean;
  showGradient: boolean;
  showCategory: boolean;
  showKmDecimals: boolean;
  showElevationProfile: boolean;
  noteWidthCm: number;
  colors: {
    start: RowColor;
    finish: RowColor;
    hillHC: RowColor;
    hill1: RowColor;
    hill2: RowColor;
    hill3: RowColor;
    hill4: RowColor;
    hillUncat: RowColor;
    feed: RowColor;
    sprint: RowColor;
    custom: RowColor;
    cobble: RowColor;
    neutral: RowColor;
  };
}

export const DEFAULT_NOTE_SETTINGS: NoteSettings = {
  showGain: true,
  showGradient: true,
  showCategory: true,
  showKmDecimals: true,
  showElevationProfile: false,
  noteWidthCm: 5,
  colors: {
    start:     { bg: '#000000', text: '#ffffff' },
    finish:    { bg: '#000000', text: '#ffffff' },
    hillHC:    { bg: '#450a0a', text: '#ffffff' },
    hill1:     { bg: '#dc2626', text: '#ffffff' },
    hill2:     { bg: '#ea580c', text: '#ffffff' },
    hill3:     { bg: '#f59e0b', text: '#000000' },
    hill4:     { bg: '#facc15', text: '#000000' },
    hillUncat: { bg: '#d1d5db', text: '#000000' },
    feed:      { bg: '#15803d', text: '#ffffff' },
    sprint:    { bg: '#1d4ed8', text: '#ffffff' },
    custom:    { bg: '#6d28d9', text: '#ffffff' },
    cobble:    { bg: '#44403c', text: '#ffffff' },
    neutral:   { bg: '#ffffff', text: '#000000' },
  },
};

export interface PrintOptions {
  copies: number;
  paper: 'A4' | 'Letter';
  orientation: 'portrait' | 'landscape';
  marginMm: number;
  gapMm: number;
  cutMarks: boolean;
  tapeTabMm: number; // blank strip above the note for tape; 0 = none
}

export const DEFAULT_PRINT_OPTIONS: PrintOptions = {
  copies: 1,
  paper: 'A4',
  orientation: 'portrait',
  marginMm: 10,
  gapMm: 4,
  cutMarks: true,
  tapeTabMm: 0,
};
