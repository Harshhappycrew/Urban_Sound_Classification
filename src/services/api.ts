import { AudioSample, HotspotCluster, ForecastPoint, Anomaly, ClassDistribution, OverviewStats } from '@/types/audio';

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? 'http://127.0.0.1:8000';

console.log('API Base URL:', API_BASE);

const buildUrl = (path: string) => `${API_BASE}${path}`;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const url = buildUrl(path);
  console.log('🔵 API Request:', url);
  
  try {
    const response = await fetch(url, init);
    const status = response.status;
    const statusText = response.statusText;
    console.log(`🟢 API Response: ${status} ${statusText}`);
    
    if (!response.ok) {
      const message = await response.text();
      console.error(`❌ API Error - ${status}: ${message}`);
      throw new Error(message || `Request failed with status ${response.status}`);
    }
    
    const data = await response.json() as T;
    console.log('📦 Response data:', data);
    return data;
  } catch (error) {
    console.error('❌ API Error caught:', error);
    if (error instanceof TypeError) {
      if (error.message.includes('fetch')) {
        throw new Error(`Cannot connect to backend at ${API_BASE}. Make sure the backend is running on port 8000.`);
      }
      if (error.message.includes('JSON')) {
        throw new Error(`Backend responded but returned invalid JSON. Check if backend is fully initialized.`);
      }
    }
    throw error;
  }
}

export const api = {
  async getAudioSamples(): Promise<AudioSample[]> {
    const { samples } = await request<{ samples: AudioSample[]; total: number }>('/api/audio/list');
    return samples;
  },

  async getAudioSample(sampleId: string): Promise<AudioSample> {
    return request<AudioSample>(`/api/audio/${sampleId}`);
  },

  getAudioFileUrl(sampleId: string): string {
    return buildUrl(`/api/audio/${sampleId}/file`);
  },

  getSpectrogramUrl(sampleId: string): string {
    return buildUrl(`/api/audio/${sampleId}/spectrogram`);
  },

  async getHotspots(): Promise<HotspotCluster[]> {
    const { hotspots } = await request<{ hotspots: HotspotCluster[]; total: number }>('/api/hotspots');
    return hotspots;
  },

  async getForecast(): Promise<ForecastPoint[]> {
    const { forecast } = await request<{ forecast: ForecastPoint[] }>('/api/forecast');
    return forecast;
  },

  async getAnomalies(): Promise<Anomaly[]> {
    const { anomalies } = await request<{ anomalies: Anomaly[]; total: number }>('/api/anomalies');
    return anomalies;
  },

  async getStats(): Promise<OverviewStats> {
    return request<OverviewStats>('/api/stats');
  },

  async getClassDistribution(): Promise<ClassDistribution[]> {
    const { distribution } = await request<{ distribution: ClassDistribution[] }>('/api/distribution');
    return distribution;
  },
};

export type ApiClient = typeof api;
