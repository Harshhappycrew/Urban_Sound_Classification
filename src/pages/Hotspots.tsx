import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import HotspotsMap from '@/components/map/HotspotsMap';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { api } from '@/services/api';
import { HotspotCluster } from '@/types/audio';

const Hotspots = () => {
  const [clusters, setClusters] = useState<HotspotCluster[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadClusters = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await api.getHotspots();
        setClusters(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load hotspot data');
      } finally {
        setLoading(false);
      }
    };

    loadClusters();
  }, []);

  const getIntensityBadge = (avgDb: number) => {
    if (avgDb >= 80) return <Badge variant="destructive">High</Badge>;
    if (avgDb >= 70) return <Badge className="bg-orange-500">Medium</Badge>;
    return <Badge variant="secondary">Low</Badge>;
  };

  if (loading) {
    return (
      <DashboardLayout>
        <p className="text-muted-foreground">Loading hotspot data…</p>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <p className="text-destructive">{error}</p>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Hotspot Detection</h1>
          <p className="text-muted-foreground mt-1">
            Noise clusters identified using spatial analysis
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <HotspotsMap clusters={clusters} />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Cluster Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {clusters.map((cluster) => (
                <div
                  key={cluster.id}
                  className="p-4 rounded-lg border border-border bg-muted/30"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold">Cluster {cluster.id}</span>
                    {getIntensityBadge(cluster.avgDecibel)}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <p className="text-muted-foreground">Avg dB</p>
                      <p className="font-medium">{cluster.avgDecibel} dB</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Samples</p>
                      <p className="font-medium">{cluster.sampleCount}</p>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Cluster Details</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cluster ID</TableHead>
                  <TableHead>Centroid (Lat, Lng)</TableHead>
                  <TableHead>Avg Decibel</TableHead>
                  <TableHead>Sample Count</TableHead>
                  <TableHead>Intensity</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clusters.map((cluster) => (
                  <TableRow key={cluster.id}>
                    <TableCell className="font-medium">#{cluster.id}</TableCell>
                    <TableCell className="font-mono text-sm">
                      {cluster.centroid.lat.toFixed(4)}, {cluster.centroid.lng.toFixed(4)}
                    </TableCell>
                    <TableCell>{cluster.avgDecibel} dB</TableCell>
                    <TableCell>{cluster.sampleCount}</TableCell>
                    <TableCell>{getIntensityBadge(cluster.avgDecibel)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Hotspots;
