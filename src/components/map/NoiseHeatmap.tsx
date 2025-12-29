import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AudioSample } from '@/types/audio';

interface NoiseHeatmapProps {
  samples: AudioSample[];
  title?: string;
  height?: string;
}

const NoiseHeatmap = ({ samples, title = 'Noise Heatmap', height = 'h-96' }: NoiseHeatmapProps) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    // Initialize map centered on NYC
    const map = L.map(mapRef.current).setView([20.5937, 78.9629], 5);
    mapInstanceRef.current = map;

    // Add tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Clear existing markers
    map.eachLayer((layer) => {
      if (layer instanceof L.CircleMarker) {
        map.removeLayer(layer);
      }
    });

    // Add markers for each sample
    samples.forEach((sample) => {
      const intensity = (sample.decibelLevel - 50) / 50;
      const color = `hsl(${120 - intensity * 120}, 70%, 50%)`;
      const radius = 5 + intensity * 10;

      L.circleMarker([sample.latitude, sample.longitude], {
        radius,
        fillColor: color,
        color: color,
        weight: 1,
        opacity: 0.8,
        fillOpacity: 0.5,
      })
        .bindPopup(
          `<strong>${sample.class.replace(/_/g, ' ')}</strong><br/>
           ${Math.round(sample.decibelLevel)} dB<br/>
           ${sample.filename}`
        )
        .addTo(map);
    });

    // Fit bounds to markers
    if (samples.length > 0) {
      const bounds = L.latLngBounds(samples.map((s) => [s.latitude, s.longitude]));
      map.fitBounds(bounds, { padding: [20, 20] });
    }
  }, [samples]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div ref={mapRef} className={`${height} rounded-lg`} />
        <div className="flex items-center justify-center gap-4 mt-4">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full" style={{ backgroundColor: 'hsl(120, 70%, 50%)' }} />
            <span className="text-sm text-muted-foreground">Low (50 dB)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full" style={{ backgroundColor: 'hsl(60, 70%, 50%)' }} />
            <span className="text-sm text-muted-foreground">Medium (75 dB)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full" style={{ backgroundColor: 'hsl(0, 70%, 50%)' }} />
            <span className="text-sm text-muted-foreground">High (100 dB)</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default NoiseHeatmap;
