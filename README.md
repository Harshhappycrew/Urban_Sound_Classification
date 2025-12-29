<div align="left">
  <h1>Urban Sound Classification</h1>
  <p>Interactive dashboard for urban noise analytics with FastAPI + React</p>
  <p>
    <em>Windows-friendly setup • Indian metropolitan maps • Typed API integration</em>
  </p>
</div>

---

## Table of Contents
- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
  - [Frontend (Vite + React + TS)](#frontend-vite--react--ts)
  - [Backend (FastAPI)](#backend-fastapi)
  - [Key Endpoints](#key-endpoints)
- [Configuration](#configuration)
- [Install & Run (Windows)](#install--run-windows)
  - [Prerequisites](#prerequisites)
  - [Quick Start (Automated)](#quick-start-automated)
  - [1) Install frontend dependencies](#1-install-frontend-dependencies)
  - [2) Set up backend and install Python packages](#2-set-up-backend-and-install-python-packages)
  - [3) Prepare dataset](#3-prepare-dataset)
  - [4) Run the backend](#4-run-the-backend)
  - [5) Run the frontend (pointing to backend)](#5-run-the-frontend-pointing-to-backend)
- [Verifying Functionality](#verifying-functionality)
- [Troubleshooting](#troubleshooting)
  - ["Failed to fetch" or "Cannot connect" errors](#failed-to-fetch-or-cannot-connect-errors)
  - [CORS errors](#cors-errors)
  - [Dataset not found warnings](#dataset-not-found-warnings)
  - [Assets don't load](#assets-dont-load)
- [Next Enhancements](#next-enhancements)
- [Screenshots](#screenshots)

## Overview
- **Frontend**: Vite + React + TypeScript, Tailwind CSS (utility styles) and a reusable UI component library.
- **Backend**: FastAPI (Python) for data processing and ML analysis.
- **Data**: UrbanSound dataset (local files). Backend exposes processed data via JSON endpoints and media streams (audio, spectrograms).

## Features
- Typed API service connecting React pages to FastAPI
- Noise heatmaps, hotspot clusters, anomalies, and forecasts
- Audio playback and spectrogram rendering
- Maps centered on Indian metropolitan cities (Mumbai, Delhi, Bangalore, Chennai, Kolkata, Hyderabad, Pune, Ahmedabad, Jaipur, Surat)
- Windows-first setup with clear troubleshooting steps

## Architecture

### Frontend (Vite + React + TS)
- **Entry**: `src/main.tsx` bootstraps the app; routes/pages live under `src/pages`.
- **Layout**: `src/components/layout/DashboardLayout.tsx` provides the main shell; `Sidebar.tsx` for navigation.
- **UI Components**: Under `src/components/ui/` (cards, table, inputs, dialogs, etc.).
- **Maps & Charts**:
  - Maps: `src/components/map/NoiseHeatmap.tsx`, `HotspotsMap.tsx`, `AnomalyMap.tsx` using Leaflet.
  - Charts: `src/components/charts/*` for distribution, decibel timelines, forecasts.
- **Audio Tools**: `src/components/audio/AudioPlayer.tsx`, `SpectrogramViewer.tsx`, `MFCCChart.tsx`.
- **Types**: Shared TypeScript models in `src/types/audio.ts` (e.g., `AudioSample`, `HotspotCluster`, `ForecastPoint`).
- **API Service**: `src/services/api.ts` centralizes calls to the FastAPI backend with typed responses and a configurable base URL via `VITE_API_URL`.

#### Frontend Data Flow
1. Pages (e.g., `Overview`, `Heatmap`) call methods in `api.ts`.
2. `api.ts` fetches data from FastAPI endpoints and returns typed objects.
3. Components render maps/charts/tables using this data.
4. Asset URLs (audio/spectrogram) are constructed by `api.ts` for direct streaming from the backend.

### Backend (FastAPI)
- **App**: `backend/app/main.py` defines endpoints and wires services.
- **Services**: `backend/app/services/` includes `audio_processor.py` (feature extraction, spectrograms) and `ml_models.py` (hotspots, forecast, anomaly detection).
- **Models**: `backend/app/models/schemas.py` documents expected shapes for responses.
- **Dataset**: `backend/dataset/` with `audio_files/` and `metadata.csv`.
- **CORS**: Configured to allow Vite dev server (5173) and others.

#### Key Endpoints
- `GET /` — Health check
- `GET /api/audio/list` — All processed audio samples
- `GET /api/audio/{id}` — Single sample details
- `GET /api/audio/{id}/file` — Stream the `.wav` file
- `GET /api/audio/{id}/spectrogram` — Spectrogram image (PNG)
- `GET /api/hotspots` — Noise hotspot clusters
- `GET /api/forecast` — Forecast points
- `GET /api/anomalies` — Detected anomalies
- `GET /api/stats` — Overview stats
- `GET /api/distribution` — Class distribution

### Configuration
- **Frontend**: `VITE_API_URL` environment variable controls the backend base URL.
- **Backend**: Expects dataset directory at `backend/dataset/` with `audio_files/` and `metadata.csv`.

## Install & Run (Windows)

### Prerequisites
- Node.js (LTS recommended)
- Python 3.9+ (matching backend requirements)
- Git (optional)

### Quick Start (Automated)
Run the startup script that launches both servers:
```powershell
cd "h:\app\Major project Sem6\Urban_Sound_Classification"
.\start.ps1
```
This will open two terminal windows (backend and frontend) and provide URLs once ready.

### 1) Install frontend dependencies
```powershell
cd "h:\app\Major project Sem6\Urban_Sound_Classification"
npm install
```
**Note**: If you encounter peer dependency conflicts, the `package.json` has been configured with `react-leaflet@^4.2.1` (compatible with React 18).

### 2) Set up backend and install Python packages
```powershell
cd "h:\app\Major project Sem6\Urban_Sound_Classification\backend"; pip install -r requirements.txt
```

### 3) Prepare dataset
Create the following structure inside `backend/`:
```
backend/
  dataset/
    audio_files/
      fold1/ ... (or flat .wav files)
    metadata.csv
```
For UrbanSound8K:
- Copy `UrbanSound8K/audio/` to `backend/dataset/audio_files/`
- Copy `UrbanSound8K/metadata/UrbanSound8K.csv` to `backend/dataset/metadata.csv`

### 4) Run the backend
```powershell
cd "h:\app\Major project Sem6\Urban_Sound_Classification\backend"
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```
**Important**:
- The backend will process all audio files on startup. With UrbanSound8K (8732 files), this takes **2-5 minutes**
- You may see a `UserWarning` about "Empty filters detected in mel frequency basis" — this is normal for some audio files with lower sampling rates and does not indicate an error
- Wait for the message **`INFO: Application startup complete.`** before using the frontend
- If you change backend code, restart the server manually (no auto-reload)

The API will be available at `http://localhost:8000` or `http://127.0.0.1:8000`.

### 5) Run the frontend (pointing to backend)
A `.env` file has been created with `VITE_API_URL=http://127.0.0.1:8000`. After any change to `.env`, restart the dev server:
```powershell
cd "h:\app\Major project Sem6\Urban_Sound_Classification"
npm run dev
```
Open the printed local URL (usually `http://localhost:5173` or another available port).

## Verifying Functionality
- **Overview page**: Should load stats and distribution; timeline uses sample decibel levels.
- **Heatmap**: Samples plotted on the map; filter by class/fold/decibel.
- **Hotspots**: Polygons and centroids from `/api/hotspots`.
- **Forecast**: Data from `/api/forecast` renders chart and stats.
- **Anomalies**: List and map from `/api/anomalies`.
- **Audio Explorer**: Table populated from `/api/audio/list`. Hook up audio streaming by using `api.getAudioFileUrl(sample.id)`.

## Troubleshooting

### "Failed to fetch" or "Cannot connect" errors
1. **Check backend is running and fully loaded**:
   - Backend takes 2-5 minutes to process 8,732 audio files on startup
   - Wait for this message in the backend console: `INFO: Application startup complete.`
   - Open http://127.0.0.1:8000/docs to verify the API is responding

2. **Verify frontend has correct .env**:
   - File `.env` should exist in project root with `VITE_API_URL=http://127.0.0.1:8000`
   - If you edited `.env`, **restart `npm run dev`** (Vite only reads env on startup)

3. **Check browser DevTools Console (F12)**:
   - Look for logs starting with 🔵, 🟢, ❌ (these show API requests and responses)
   - If you see 🟢 logs, the backend is responding—the issue is elsewhere
   - If requests are failing, the logs will show which endpoint and why

4. **Verify port 8000 is not in use**:
   ```powershell
   netstat -ano | findstr :8000
   ```
   If something is using it, kill the process or use a different port

5. **Hard reload the frontend**:
   - Press `Ctrl+Shift+Delete` in your browser to clear cache
   - Then visit the frontend URL again

### CORS errors
- Ensure backend is running on `http://127.0.0.1:8000` (not `localhost`)
- The backend is configured to allow `127.0.0.1:5173`, `127.0.0.1:3000`, `localhost:5173`, and `localhost:3000`

### Dataset not found warnings
- `backend/app/main.py` logs the expected structure on startup.
- Verify the `backend/dataset/` folder exists with `audio_files/` and `metadata.csv`.
- Without a dataset, the backend will still run but endpoints will return 503 errors.

### Assets don't load
- Check the URLs built by `api.ts` and that files exist in `backend/dataset/audio_files/`.
- Verify file permissions allow the backend to read audio files.

## Next Enhancements
- Wire `AudioPlayer` to stream real audio via `api.getAudioFileUrl(id)`.
- Add retries/toasts for network errors.
- Containerize with Docker for consistent dev env.
- Add unit tests for services and pages.

## Screenshots
Add screenshots to showcase the UI and maps. Suggested paths:
- `docs/screenshots/overview.png`
- `docs/screenshots/heatmap.png`
- `docs/screenshots/hotspots.png`
- `docs/screenshots/anomalies.png`
- `docs/screenshots/audio-explorer.png`

