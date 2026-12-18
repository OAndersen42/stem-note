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
    hillHC:    { bg: '#7f1d1d', text: '#ffffff' },
    hill1:     { bg: '#dc2626', text: '#ffffff' },
    hill2:     { bg: '#ea580c', text: '#ffffff' },
    hill3:     { bg: '#d97706', text: '#000000' },
    hill4:     { bg: '#fef08a', text: '#000000' },
    hillUncat: { bg: '#f3f4f6', text: '#000000' },
    feed:      { bg: '#bbf7d0', text: '#000000' },
    sprint:    { bg: '#bfdbfe', text: '#000000' },
    custom:    { bg: '#ede9fe', text: '#000000' },
    cobble:    { bg: '#6b7280', text: '#ffffff' },
    neutral:   { bg: '#ffffff', text: '#000000' },
  },
};
