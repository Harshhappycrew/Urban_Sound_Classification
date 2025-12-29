# Noise Analytics Backend

FastAPI backend for processing UrbanSound dataset and running ML analysis.

## Setup

### 1. Install Python Dependencies

```bash
cd backend
pip install -r requirements.txt
```

### 2. Prepare Dataset

Create the following folder structure inside the `backend` directory:

```
backend/
├── dataset/
│   ├── audio_files/
│   │   ├── fold1/
│   │   │   ├── 123-1-0-0.wav
│   │   │   └── ...
│   │   ├── fold2/
│   │   │   └── ...
│   │   └── ... (or flat structure with all .wav files)
│   └── metadata.csv
├── app/
├── requirements.txt
└── README.md
```

**For UrbanSound8K:**
- Download from: https://urbansounddataset.weebly.com/urbansound8k.html
- Copy `UrbanSound8K/audio/` contents to `dataset/audio_files/`
- Copy `UrbanSound8K/metadata/UrbanSound8K.csv` to `dataset/metadata.csv`

**Expected metadata.csv columns:**
- `slice_file_name` - audio filename
- `fsID` - Freesound ID
- `start` - start time
- `end` - end time
- `salience` - foreground/background
- `fold` - fold number (1-10)
- `classID` - class number (0-9)
- `class` - class name

### 3. Run the Server

```bash
cd backend
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at `http://localhost:8000`

## API Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /` | Health check |
| `GET /api/audio/list` | List all processed audio samples |
| `GET /api/audio/{id}` | Get single sample details |
| `GET /api/audio/{id}/file` | Stream audio file |
| `GET /api/audio/{id}/spectrogram` | Get spectrogram image |
| `GET /api/hotspots` | Get detected noise hotspots |
| `GET /api/forecast` | Get noise level forecast |
| `GET /api/anomalies` | Get detected anomalies |
| `GET /api/stats` | Get overview statistics |
| `GET /api/distribution` | Get class distribution |

## API Documentation

Once running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Connecting to Frontend

Update your frontend to fetch from the API:

```typescript
// Example: Replace mock data with API calls
const API_URL = 'http://localhost:8000';

// Fetch audio samples
const response = await fetch(`${API_URL}/api/audio/list`);
const { samples } = await response.json();

// Fetch hotspots
const hotspotsRes = await fetch(`${API_URL}/api/hotspots`);
const { hotspots } = await hotspotsRes.json();
```

## ML Features

### Hotspot Detection
- Uses KMeans clustering (configurable to DBSCAN)
- Groups samples by geographic location and dB level
- Generates convex hull polygons for visualization

### Forecasting
- Uses RandomForest for time-series prediction
- Features: hour of day, day of week, temporal index
- Provides 24-hour forecast with confidence intervals

### Anomaly Detection
- Uses Isolation Forest algorithm
- Features: dB level, duration, MFCC coefficients
- Severity levels: low, medium, high, critical
