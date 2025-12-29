import { useEffect, useState } from 'react';
import { Volume2, Music, Clock, Gauge, Layers } from 'lucide-react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import StatsCard from '@/components/stats/StatsCard';
import ClassDistributionChart from '@/components/charts/ClassDistributionChart';
import DecibelChart from '@/components/charts/DecibelChart';
import { api } from '@/services/api';
import { ClassDistribution, OverviewStats } from '@/types/audio';

const Overview = () => {
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [distribution, setDistribution] = useState<ClassDistribution[]>([]);
  const [timelineData, setTimelineData] = useState<Array<{ timestamp: string; value: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);
        const [statsData, distributionData, samples] = await Promise.all([
          api.getStats(),
          api.getClassDistribution(),
          api.getAudioSamples(),
        ]);

        setStats(statsData);
        setDistribution(distributionData);
        setTimelineData(
          samples.slice(0, 24).map((sample) => ({
            timestamp: sample.timestamp,
            value: sample.decibelLevel,
          }))
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load overview data');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  if (loading) {
    return (
      <DashboardLayout>
        <p className="text-muted-foreground">Loading overview data…</p>
      </DashboardLayout>
    );
  }

  if (error || !stats) {
    return (
      <DashboardLayout>
        <p className="text-destructive">{error || 'No overview data available'}</p>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Overview</h1>
          <p className="text-muted-foreground mt-1">
            Environmental noise analytics summary
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          <StatsCard
            title="Total Samples"
            value={stats.totalSamples}
            icon={Music}
            variant="primary"
          />
          <StatsCard
            title="Average dB"
            value={`${stats.avgDecibel} dB`}
            icon={Volume2}
          />
          <StatsCard
            title="Max dB"
            value={`${stats.maxDecibel} dB`}
            icon={Gauge}
            variant="danger"
          />
          <StatsCard
            title="Min dB"
            value={`${stats.minDecibel} dB`}
            icon={Gauge}
          />
          <StatsCard
            title="Sound Classes"
            value={stats.uniqueClasses}
            icon={Layers}
          />
          <StatsCard
            title="Total Duration"
            value={`${Math.round(stats.totalDuration / 60)}m`}
            subtitle={`${stats.totalDuration}s`}
            icon={Clock}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ClassDistributionChart data={distribution} />
          <DecibelChart data={timelineData} title="Recent Decibel Levels" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {distribution.slice(0, 5).map((item) => (
            <div
              key={item.class}
              className="p-4 rounded-lg border border-border bg-card"
            >
              <div className="flex items-center gap-2 mb-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-sm font-medium capitalize">
                  {item.class.replace(/_/g, ' ')}
                </span>
              </div>
              <p className="text-2xl font-bold">{item.count}</p>
              <p className="text-xs text-muted-foreground">
                Avg: {item.avgDecibel} dB
              </p>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Overview;
