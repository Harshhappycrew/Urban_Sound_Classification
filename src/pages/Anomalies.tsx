import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import AnomalyMap from '@/components/map/AnomalyMap';
import StatsCard from '@/components/stats/StatsCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, AlertCircle, AlertOctagon, Info } from 'lucide-react';
import { api } from '@/services/api';
import { Anomaly } from '@/types/audio';

const severityConfig: Record<Anomaly['severity'], { 
  color: string; 
  icon: typeof AlertTriangle;
  variant: 'default' | 'secondary' | 'destructive' | 'outline';
}> = {
  low: { color: 'bg-green-500', icon: Info, variant: 'secondary' },
  medium: { color: 'bg-yellow-500', icon: AlertCircle, variant: 'outline' },
  high: { color: 'bg-orange-500', icon: AlertTriangle, variant: 'default' },
  critical: { color: 'bg-red-500', icon: AlertOctagon, variant: 'destructive' },
};

const Anomalies = () => {
  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadAnomalies = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await api.getAnomalies();
        setAnomalies(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load anomalies');
      } finally {
        setLoading(false);
      }
    };

    loadAnomalies();
  }, []);

  const severityCounts = anomalies.reduce((acc, a) => {
    acc[a.severity] = (acc[a.severity] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  if (loading) {
    return (
      <DashboardLayout>
        <p className="text-muted-foreground">Loading anomalies…</p>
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
          <h1 className="text-3xl font-bold">Anomaly Detection</h1>
          <p className="text-muted-foreground mt-1">
            Unusually loud noise events detected
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatsCard
            title="Total Anomalies"
            value={anomalies.length}
            icon={AlertTriangle}
            variant="warning"
          />
          <StatsCard
            title="Critical"
            value={severityCounts.critical || 0}
            icon={AlertOctagon}
            variant="danger"
          />
          <StatsCard
            title="High"
            value={severityCounts.high || 0}
            icon={AlertTriangle}
            variant="warning"
          />
          <StatsCard
            title="Medium / Low"
            value={(severityCounts.medium || 0) + (severityCounts.low || 0)}
            icon={AlertCircle}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <AnomalyMap anomalies={anomalies} />

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Detection Method</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Anomalies are detected using Isolation Forest algorithm and threshold-based rules.
              </p>
              <div className="space-y-3">
                <div className="p-3 rounded-lg border border-border">
                  <p className="font-medium text-sm">Threshold Rules</p>
                  <ul className="text-xs text-muted-foreground mt-2 space-y-1">
                    <li>• Critical: &gt; 95 dB</li>
                    <li>• High: 90-95 dB</li>
                    <li>• Medium: 85-90 dB</li>
                    <li>• Low: 80-85 dB</li>
                  </ul>
                </div>
                <div className="p-3 rounded-lg border border-border">
                  <p className="font-medium text-sm">Isolation Forest</p>
                  <ul className="text-xs text-muted-foreground mt-2 space-y-1">
                    <li>• Contamination: 0.1</li>
                    <li>• Features: dB, duration, MFCCs</li>
                    <li>• Samples: {anomalies.length} detected</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Anomaly List</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Filename</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Decibel</TableHead>
                  <TableHead>Severity</TableHead>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Reason</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {anomalies.map((anomaly) => {
                  const config = severityConfig[anomaly.severity];
                  return (
                    <TableRow key={anomaly.id}>
                      <TableCell className="font-mono text-sm">
                        {anomaly.filename}
                      </TableCell>
                      <TableCell className="capitalize">
                        {anomaly.class.replace(/_/g, ' ')}
                      </TableCell>
                      <TableCell className="font-medium">
                        {anomaly.decibelLevel} dB
                      </TableCell>
                      <TableCell>
                        <Badge variant={config.variant} className="capitalize">
                          {anomaly.severity}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {new Date(anomaly.timestamp).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-xs truncate">
                        {anomaly.reason}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Anomalies;
