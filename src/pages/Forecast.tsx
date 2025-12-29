import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import ForecastChart from '@/components/charts/ForecastChart';
import StatsCard from '@/components/stats/StatsCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, TrendingDown, Clock, Target } from 'lucide-react';
import { api } from '@/services/api';
import { ForecastPoint } from '@/types/audio';

const Forecast = () => {
  const [forecastData, setForecastData] = useState<ForecastPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadForecast = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await api.getForecast();
        setForecastData(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load forecast data');
      } finally {
        setLoading(false);
      }
    };

    loadForecast();
  }, []);

  const actualData = forecastData.filter((d) => d.actual !== null);
  const futureData = forecastData.filter((d) => d.actual === null);

  const avgActual = actualData.length
    ? actualData.reduce((sum, d) => sum + (d.actual || 0), 0) / actualData.length
    : 0;
  const avgPredicted = futureData.length
    ? futureData.reduce((sum, d) => sum + d.predicted, 0) / futureData.length
    : 0;
  const trend = avgPredicted - avgActual;

  return (
    <DashboardLayout>
      {loading ? (
        <p className="text-muted-foreground">Loading forecast…</p>
      ) : error ? (
        <p className="text-destructive">{error}</p>
      ) : (
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold">Noise Forecasting</h1>
            <p className="text-muted-foreground mt-1">
              Predicted noise levels for the next 12 hours
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatsCard
              title="Current Level"
              value={`${Math.round(avgActual)} dB`}
              icon={Target}
              variant="primary"
            />
            <StatsCard
              title="Predicted Avg"
              value={`${Math.round(avgPredicted)} dB`}
              icon={TrendingUp}
            />
            <StatsCard
              title="Trend"
              value={`${trend > 0 ? '+' : ''}${Math.round(trend)} dB`}
              icon={trend > 0 ? TrendingUp : TrendingDown}
              variant={trend > 5 ? 'warning' : 'default'}
            />
            <StatsCard
              title="Forecast Window"
              value="12 hrs"
              icon={Clock}
            />
          </div>

          <ForecastChart data={forecastData} />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Model Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Model Type</p>
                    <p className="font-medium">LSTM / Time Series</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Training Data</p>
                    <p className="font-medium">24 hours</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Confidence Level</p>
                    <p className="font-medium">95%</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">RMSE</p>
                    <p className="font-medium">3.2 dB</p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  Note: This is simulated forecast data. Connect your backend for real predictions.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Hourly Predictions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {futureData.map((point, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2 rounded-lg bg-muted/30"
                    >
                      <span className="text-sm">
                        {new Date(point.timestamp).toLocaleTimeString('en-US', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      <div className="flex items-center gap-4">
                        <span className="text-sm font-medium">
                          {Math.round(point.predicted)} dB
                        </span>
                        <span className="text-xs text-muted-foreground">
                          ±{Math.round((point.confidenceHigh - point.confidenceLow) / 2)} dB
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default Forecast;
