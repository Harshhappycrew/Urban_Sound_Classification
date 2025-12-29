import { AudioSample, HotspotCluster, ForecastPoint, Anomaly, ClassDistribution, OverviewStats } from '@/types/audio';

const SOUND_CLASSES = [
  { name: 'air_conditioner', id: 0, color: '#3b82f6' },
  { name: 'car_horn', id: 1, color: '#ef4444' },
  { name: 'children_playing', id: 2, color: '#22c55e' },
  { name: 'dog_bark', id: 3, color: '#f59e0b' },
  { name: 'drilling', id: 4, color: '#8b5cf6' },
  { name: 'engine_idling', id: 5, color: '#06b6d4' },
  { name: 'gun_shot', id: 6, color: '#dc2626' },
  { name: 'jackhammer', id: 7, color: '#ec4899' },
  { name: 'siren', id: 8, color: '#f97316' },
  { name: 'street_music', id: 9, color: '#14b8a6' },
];

// Indian metropolitan cities
const INDIAN_CITIES = [
  { name: "Mumbai", lat: 19.0760, lng: 72.8777 },
  { name: "Delhi", lat: 28.7041, lng: 77.1025 },
  { name: "Bangalore", lat: 12.9716, lng: 77.5946 },
  { name: "Hyderabad", lat: 17.3850, lng: 78.4867 },
  { name: "Chennai", lat: 13.0827, lng: 80.2707 },
  { name: "Kolkata", lat: 22.5726, lng: 88.3639 },
  { name: "Pune", lat: 18.5204, lng: 73.8567 },
  { name: "Ahmedabad", lat: 23.0225, lng: 72.5714 },
  { name: "Jaipur", lat: 26.9124, lng: 75.7873 },
  { name: "Surat", lat: 21.1702, lng: 72.8311 }
];

// Generate synthetic coordinates around Indian cities
const generateCoordinates = (index: number) => {
  const city = INDIAN_CITIES[index % INDIAN_CITIES.length];
  const spread = 0.01; // Smaller spread for city boundaries
  return {
    lat: city.lat + (Math.random() - 0.5) * spread,
    lng: city.lng + (Math.random() - 0.5) * spread,
  };
};

// Generate mock audio samples
export const generateMockSamples = (count: number = 100): AudioSample[] => {
  const samples: AudioSample[] = [];
  const baseTime = new Date('2024-01-01T00:00:00');

  for (let i = 0; i < count; i++) {
    const soundClass = SOUND_CLASSES[Math.floor(Math.random() * SOUND_CLASSES.length)];
    const coords = generateCoordinates(i);
    const timestamp = new Date(baseTime.getTime() + i * 3600000);

    samples.push({
      id: `sample_${i.toString().padStart(4, '0')}`,
      filename: `${soundClass.name}_${i}.wav`,
      class: soundClass.name,
      classId: soundClass.id,
      fold: (i % 10) + 1,
      duration: Math.random() * 4 + 1,
      sampleRate: 22050,
      decibelLevel: Math.random() * 40 + 50,
      latitude: coords.lat,
      longitude: coords.lng,
      timestamp: timestamp.toISOString(),
      mfccs: Array.from({ length: 13 }, () => Math.random() * 10 - 5),
    });
  }

  return samples;
};

export const mockSamples = generateMockSamples(150);

export const getClassDistribution = (): ClassDistribution[] => {
  const distribution: Record<string, { count: number; totalDb: number; color: string }> = {};

  mockSamples.forEach((sample) => {
    if (!distribution[sample.class]) {
      const classInfo = SOUND_CLASSES.find((c) => c.name === sample.class);
      distribution[sample.class] = { count: 0, totalDb: 0, color: classInfo?.color || '#888' };
    }
    distribution[sample.class].count++;
    distribution[sample.class].totalDb += sample.decibelLevel;
  });

  return Object.entries(distribution).map(([className, data]) => ({
    class: className,
    count: data.count,
    avgDecibel: Math.round(data.totalDb / data.count),
    color: data.color,
  }));
};

export const getOverviewStats = (): OverviewStats => {
  const dbLevels = mockSamples.map((s) => s.decibelLevel);
  const classes = new Set(mockSamples.map((s) => s.class));

  return {
    totalSamples: mockSamples.length,
    avgDecibel: Math.round(dbLevels.reduce((a, b) => a + b, 0) / dbLevels.length),
    maxDecibel: Math.round(Math.max(...dbLevels)),
    minDecibel: Math.round(Math.min(...dbLevels)),
    uniqueClasses: classes.size,
    totalDuration: Math.round(mockSamples.reduce((sum, s) => sum + s.duration, 0)),
  };
};

export const getHotspots = (): HotspotCluster[] => {
  const clusters: HotspotCluster[] = [];
  const numClusters = 5;

  for (let i = 0; i < numClusters; i++) {
    const clusterSamples = mockSamples.slice(i * 20, (i + 1) * 20);
    const centroidLat = clusterSamples.reduce((sum, s) => sum + s.latitude, 0) / clusterSamples.length;
    const centroidLng = clusterSamples.reduce((sum, s) => sum + s.longitude, 0) / clusterSamples.length;

    clusters.push({
      id: i + 1,
      centroid: { lat: centroidLat, lng: centroidLng },
      avgDecibel: Math.round(clusterSamples.reduce((sum, s) => sum + s.decibelLevel, 0) / clusterSamples.length),
      sampleCount: clusterSamples.length,
      samples: clusterSamples.map((s) => s.id),
      polygon: [
        [centroidLat + 0.01, centroidLng - 0.01],
        [centroidLat + 0.01, centroidLng + 0.01],
        [centroidLat - 0.01, centroidLng + 0.01],
        [centroidLat - 0.01, centroidLng - 0.01],
      ],
    });
  }

  return clusters;
};

export const getForecastData = (): ForecastPoint[] => {
  const data: ForecastPoint[] = [];
  const baseTime = new Date();

  for (let i = -24; i <= 12; i++) {
    const timestamp = new Date(baseTime.getTime() + i * 3600000);
    const baseValue = 65 + Math.sin(i / 4) * 10 + Math.random() * 5;
    const predicted = 65 + Math.sin(i / 4) * 10;

    data.push({
      timestamp: timestamp.toISOString(),
      actual: i <= 0 ? baseValue : null,
      predicted: predicted,
      confidenceLow: predicted - 8,
      confidenceHigh: predicted + 8,
    });
  }

  return data;
};

export const getAnomalies = (): Anomaly[] => {
  const highDbSamples = mockSamples
    .filter((s) => s.decibelLevel > 80)
    .slice(0, 15);

  return highDbSamples.map((sample) => {
    let severity: Anomaly['severity'];
    if (sample.decibelLevel > 95) severity = 'critical';
    else if (sample.decibelLevel > 90) severity = 'high';
    else if (sample.decibelLevel > 85) severity = 'medium';
    else severity = 'low';

    return {
      id: sample.id,
      filename: sample.filename,
      decibelLevel: Math.round(sample.decibelLevel),
      severity,
      class: sample.class,
      latitude: sample.latitude,
      longitude: sample.longitude,
      timestamp: sample.timestamp,
      reason: `Decibel level ${Math.round(sample.decibelLevel)} dB exceeds threshold`,
    };
  });
};

export { SOUND_CLASSES };
