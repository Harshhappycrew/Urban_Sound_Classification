import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Anomaly } from '@/types/audio';

interface AnomalyMapProps {
  anomalies: Anomaly[];
  title?: string;
}

const severityColors: Record<Anomaly['severity'], string> = {
  low: '#22c55e',
  medium: '#f59e0b',
  high: '#f97316',
  critical: '#ef4444',
};

const AnomalyMap = ({ anomalies, title = 'Anomaly Locations' }: AnomalyMapProps) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    const map = L.map(mapRef.current).setView([20.5937, 78.9629], 5);
    mapInstanceRef.current = map;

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
      if (layer instanceof L.Marker) {
        map.removeLayer(layer);
      }
    });

    anomalies.forEach((anomaly) => {
      const color = severityColors[anomaly.severity];
      
      const icon = L.divIcon({
        html: `<div style="background-color: ${color}; width: 16px; height: 16px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>`,
        className: 'custom-div-icon',
        iconSize: [16, 16],
      });

      L.marker([anomaly.latitude, anomaly.longitude], { icon })
        .bindPopup(
          `<strong>${anomaly.filename}</strong><br/>
           ${anomaly.decibelLevel} dB<br/>
           Severity: ${anomaly.severity}<br/>
           Class: ${anomaly.class.replace(/_/g, ' ')}`
        )
        .addTo(map);
    });

    // Fit bounds
    if (anomalies.length > 0) {
      const bounds = L.latLngBounds(anomalies.map((a) => [a.latitude, a.longitude]));
      map.fitBounds(bounds, { padding: [20, 20] });
    }
  }, [anomalies]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div ref={mapRef} className="h-80 rounded-lg" />
        <div className="flex items-center justify-center gap-4 mt-4">
          {Object.entries(severityColors).map(([severity, color]) => (
            <div key={severity} className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
              <span className="text-sm text-muted-foreground capitalize">{severity}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default AnomalyMap;
