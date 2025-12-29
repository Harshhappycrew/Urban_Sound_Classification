import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { HotspotCluster } from '@/types/audio';

interface HotspotsMapProps {
  clusters: HotspotCluster[];
  title?: string;
}

const HotspotsMap = ({ clusters, title = 'Hotspot Clusters' }: HotspotsMapProps) => {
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

    // Clear existing layers
    map.eachLayer((layer) => {
      if (layer instanceof L.Polygon || layer instanceof L.Marker) {
        map.removeLayer(layer);
      }
    });

    const colors = ['#3b82f6', '#ef4444', '#22c55e', '#f59e0b', '#8b5cf6'];

    clusters.forEach((cluster, index) => {
      const color = colors[index % colors.length];

      // Add polygon
      L.polygon(cluster.polygon as [number, number][], {
        color,
        fillColor: color,
        fillOpacity: 0.3,
        weight: 2,
      })
        .bindPopup(
          `<strong>Cluster ${cluster.id}</strong><br/>
           Avg: ${cluster.avgDecibel} dB<br/>
           Samples: ${cluster.sampleCount}`
        )
        .addTo(map);

      // Add centroid marker
      const icon = L.divIcon({
        html: `<div style="background-color: ${color}; color: white; width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 12px;">${cluster.id}</div>`,
        className: 'custom-div-icon',
        iconSize: [24, 24],
      });

      L.marker([cluster.centroid.lat, cluster.centroid.lng], { icon }).addTo(map);
    });

    // Fit bounds
    if (clusters.length > 0) {
      const allPoints = clusters.flatMap((c) => c.polygon);
      const bounds = L.latLngBounds(allPoints as [number, number][]);
      map.fitBounds(bounds, { padding: [20, 20] });
    }
  }, [clusters]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div ref={mapRef} className="h-[640px] rounded-lg" />
      </CardContent>
    </Card>
  );
};

export default HotspotsMap;
