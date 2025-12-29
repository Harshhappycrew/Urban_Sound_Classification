import { useEffect, useMemo, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import NoiseHeatmap from '@/components/map/NoiseHeatmap';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { api } from '@/services/api';
import { AudioSample } from '@/types/audio';

const Heatmap = () => {
  const [samples, setSamples] = useState<AudioSample[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [selectedFold, setSelectedFold] = useState<string>('all');
  const [dbRange, setDbRange] = useState<[number, number]>([50, 100]);

  useEffect(() => {
    const loadSamples = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await api.getAudioSamples();
        setSamples(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load samples');
      } finally {
        setLoading(false);
      }
    };

    loadSamples();
  }, []);

  const classOptions = useMemo(() => {
    const uniqueClasses = Array.from(new Set(samples.map((s) => s.class)));
    return uniqueClasses.sort();
  }, [samples]);

  const filteredSamples = samples.filter((sample) => {
    if (selectedClass !== 'all' && sample.class !== selectedClass) return false;
    if (selectedFold !== 'all' && sample.fold !== parseInt(selectedFold)) return false;
    if (sample.decibelLevel < dbRange[0] || sample.decibelLevel > dbRange[1]) return false;
    return true;
  });

  if (loading) {
    return (
      <DashboardLayout>
        <p className="text-muted-foreground">Loading heatmap data…</p>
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
          <h1 className="text-3xl font-bold">Noise Heatmap</h1>
          <p className="text-muted-foreground mt-1">
            Geographic distribution of noise levels
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Filters</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <Label>Sound Class</Label>
                <Select value={selectedClass} onValueChange={setSelectedClass}>
                  <SelectTrigger>
                    <SelectValue placeholder="All classes" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Classes</SelectItem>
                    {classOptions.map((className) => (
                      <SelectItem key={className} value={className}>
                        {className.replace(/_/g, ' ')}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Fold</Label>
                <Select value={selectedFold} onValueChange={setSelectedFold}>
                  <SelectTrigger>
                    <SelectValue placeholder="All folds" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Folds</SelectItem>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((fold) => (
                      <SelectItem key={fold} value={fold.toString()}>
                        Fold {fold}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>
                  Decibel Range: {dbRange[0]} - {dbRange[1]} dB
                </Label>
                <Slider
                  value={dbRange}
                  min={40}
                  max={110}
                  step={5}
                  onValueChange={(value) => setDbRange(value as [number, number])}
                  className="mt-4"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {filteredSamples.length} of {samples.length} samples
          </p>
        </div>

        <NoiseHeatmap samples={filteredSamples} height="h-[500px]" />
      </div>
    </DashboardLayout>
  );
};

export default Heatmap;
