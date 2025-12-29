export interface AudioSample {
  id: string;
  filename: string;
  class: string;
  classId: number;
  fold: number;
  duration: number;
  sampleRate: number;
  decibelLevel: number;
  latitude: number;
  longitude: number;
  timestamp: string;
  mfccs: number[];
  spectrogramUrl?: string;
}

export interface HotspotCluster {
  id: number;
  centroid: { lat: number; lng: number };
  avgDecibel: number;
  sampleCount: number;
  samples: string[];
  polygon: [number, number][];
}

export interface ForecastPoint {
  timestamp: string;
  actual: number | null;
  predicted: number;
  confidenceLow: number;
  confidenceHigh: number;
}

export interface Anomaly {
  id: string;
  filename: string;
  decibelLevel: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  class: string;
  latitude: number;
  longitude: number;
  timestamp: string;
  reason: string;
}

export interface ClassDistribution {
  class: string;
  count: number;
  avgDecibel: number;
  color: string;
}

export interface OverviewStats {
  totalSamples: number;
  avgDecibel: number;
  maxDecibel: number;
  minDecibel: number;
  uniqueClasses: number;
  totalDuration: number;
}
