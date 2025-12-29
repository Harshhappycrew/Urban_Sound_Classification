import { useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface SpectrogramViewerProps {
  mfccs: number[];
  title?: string;
}

const SpectrogramViewer = ({ mfccs, title = 'MFCC Visualization' }: SpectrogramViewerProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Clear canvas
    ctx.fillStyle = 'hsl(var(--muted))';
    ctx.fillRect(0, 0, width, height);

    // Generate synthetic spectrogram data based on MFCCs
    const numFrames = 50;
    const numBins = mfccs.length;
    const frameWidth = width / numFrames;
    const binHeight = height / numBins;

    for (let frame = 0; frame < numFrames; frame++) {
      for (let bin = 0; bin < numBins; bin++) {
        const baseValue = mfccs[bin] || 0;
        const noise = (Math.random() - 0.5) * 2;
        const value = Math.min(1, Math.max(0, (baseValue + 5 + noise * Math.sin(frame / 5)) / 10));
        
        // Color gradient from dark to light based on value
        const hue = 200 + value * 60;
        const lightness = 20 + value * 60;
        ctx.fillStyle = `hsl(${hue}, 70%, ${lightness}%)`;
        
        ctx.fillRect(
          frame * frameWidth,
          (numBins - bin - 1) * binHeight,
          frameWidth,
          binHeight
        );
      }
    }

    // Add axis labels
    ctx.fillStyle = 'hsl(var(--foreground))';
    ctx.font = '10px sans-serif';
    ctx.fillText('Time →', width - 40, height - 5);
    
    ctx.save();
    ctx.translate(10, height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Frequency →', 0, 0);
    ctx.restore();
  }, [mfccs]);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <canvas
          ref={canvasRef}
          width={400}
          height={150}
          className="w-full rounded-lg"
        />
      </CardContent>
    </Card>
  );
};

export default SpectrogramViewer;
