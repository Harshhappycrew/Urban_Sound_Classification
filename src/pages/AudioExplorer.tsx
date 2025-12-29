import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import AudioPlayer from '@/components/audio/AudioPlayer';
import SpectrogramViewer from '@/components/audio/SpectrogramViewer';
import MFCCChart from '@/components/audio/MFCCChart';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '@/services/api';
import { AudioSample } from '@/types/audio';

const ITEMS_PER_PAGE = 10;

const AudioExplorer = () => {
  const [samples, setSamples] = useState<AudioSample[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedSample, setSelectedSample] = useState<AudioSample | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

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

  const filteredSamples = samples.filter(
    (sample) =>
      sample.filename.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sample.class.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(filteredSamples.length / ITEMS_PER_PAGE);
  const paginatedSamples = filteredSamples.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handleSampleClick = (sample: AudioSample) => {
    setSelectedSample(sample);
    setIsDrawerOpen(true);
  };

  const getDbColor = (db: number) => {
    if (db >= 80) return 'destructive';
    if (db >= 70) return 'default';
    return 'secondary';
  };

  return (
    <DashboardLayout>
      {loading && <p className="text-muted-foreground">Loading samples…</p>}
      {error && <p className="text-destructive">{error}</p>}
      {!loading && !error && (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Audio Explorer</h1>
          <p className="text-muted-foreground mt-1">
            Browse and analyze audio samples
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by filename or class..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="pl-10"
            />
          </div>
          <p className="text-sm text-muted-foreground">
            {filteredSamples.length} samples found
          </p>
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Filename</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Decibel</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Fold</TableHead>
                  <TableHead>Timestamp</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedSamples.map((sample) => (
                  <TableRow
                    key={sample.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => handleSampleClick(sample)}
                  >
                    <TableCell className="font-mono text-sm">
                      {sample.filename}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {sample.class.replace(/_/g, ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={getDbColor(sample.decibelLevel)}>
                        {Math.round(sample.decibelLevel)} dB
                      </Badge>
                    </TableCell>
                    <TableCell>{sample.duration.toFixed(2)}s</TableCell>
                    <TableCell>{sample.fold}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(sample.timestamp).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {currentPage} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
      )}

      <Sheet open={isDrawerOpen} onOpenChange={setIsDrawerOpen}>
        <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Audio Details</SheetTitle>
          </SheetHeader>

          {selectedSample && (
            <div className="space-y-6 mt-6">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">File Information</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Filename</p>
                      <p className="font-mono">{selectedSample.filename}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Class</p>
                      <Badge variant="outline" className="capitalize mt-1">
                        {selectedSample.class.replace(/_/g, ' ')}
                      </Badge>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Decibel Level</p>
                      <p className="font-medium">
                        {Math.round(selectedSample.decibelLevel)} dB
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Duration</p>
                      <p className="font-medium">{selectedSample.duration.toFixed(2)}s</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Sample Rate</p>
                      <p className="font-medium">{selectedSample.sampleRate} Hz</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Fold</p>
                      <p className="font-medium">{selectedSample.fold}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <AudioPlayer
                filename={selectedSample.filename}
                duration={selectedSample.duration}
                audioUrl={api.getAudioFileUrl(selectedSample.id)}
              />

              <SpectrogramViewer mfccs={selectedSample.mfccs} />

              <MFCCChart mfccs={selectedSample.mfccs} />

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Location</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm font-mono">
                    {selectedSample.latitude.toFixed(6)}, {selectedSample.longitude.toFixed(6)}
                  </p>
                </CardContent>
              </Card>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </DashboardLayout>
  );
};

export default AudioExplorer;
