"""
Noise Analytics Dashboard - FastAPI Backend
Load and process UrbanSound dataset from local folder
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
import os

from app.services.audio_processor import AudioProcessor
from app.services.ml_models import MLModels
from app.models.schemas import AudioSample, HotspotCluster, ForecastPoint, Anomaly

app = FastAPI(
    title="Noise Analytics API",
    description="API for processing UrbanSound dataset and ML analysis",
    version="1.0.0"
)

# CORS middleware for frontend connection
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8080",
        "http://127.0.0.1:8080",
        "http://192.168.29.21:8080",
        "http://192.168.29.21:5173",
        "*",  # Allow all origins for development
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize services
DATASET_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "dataset")
audio_processor = AudioProcessor(DATASET_PATH)
ml_models = MLModels()

# Cache for processed data
_cached_samples = None
_cached_hotspots = None
_cached_forecast = None
_cached_anomalies = None


@app.on_event("startup")
async def startup_event():
    """Load and process dataset on startup"""
    global _cached_samples, _cached_hotspots, _cached_forecast, _cached_anomalies
    
    print(f"Loading dataset from: {DATASET_PATH}")
    
    if os.path.exists(DATASET_PATH):
        _cached_samples = audio_processor.process_dataset()
        print(f"Processed {len(_cached_samples)} audio samples")
        
        if _cached_samples:
            _cached_hotspots = ml_models.detect_hotspots(_cached_samples)
            _cached_forecast = ml_models.generate_forecast(_cached_samples)
            _cached_anomalies = ml_models.detect_anomalies(_cached_samples)
            print("ML analysis complete")
    else:
        print(f"WARNING: Dataset folder not found at {DATASET_PATH}")
        print("Please create the folder structure:")
        print("  backend/dataset/")
        print("  backend/dataset/audio_files/")
        print("  backend/dataset/metadata.csv")


@app.get("/")
async def root():
    return {"message": "Noise Analytics API", "status": "running"}


@app.get("/api/audio/list")
async def get_audio_list():
    """Get list of all processed audio samples"""
    if _cached_samples is None:
        raise HTTPException(status_code=503, detail="Dataset not loaded")
    return {"samples": _cached_samples, "total": len(_cached_samples)}


@app.get("/api/audio/{sample_id}")
async def get_audio_sample(sample_id: str):
    """Get details for a specific audio sample"""
    if _cached_samples is None:
        raise HTTPException(status_code=503, detail="Dataset not loaded")
    
    sample = next((s for s in _cached_samples if s["id"] == sample_id), None)
    if not sample:
        raise HTTPException(status_code=404, detail="Sample not found")
    return sample


@app.get("/api/audio/{sample_id}/file")
async def get_audio_file(sample_id: str):
    """Stream the actual audio file"""
    if _cached_samples is None:
        raise HTTPException(status_code=503, detail="Dataset not loaded")
    
    sample = next((s for s in _cached_samples if s["id"] == sample_id), None)
    if not sample:
        raise HTTPException(status_code=404, detail="Sample not found")
    
    # Use filePath if available (includes fold structure), otherwise fall back to filename
    relative_path = sample.get("filePath", sample["filename"])
    file_path = os.path.join(DATASET_PATH, "audio_files", relative_path)
    
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail=f"Audio file not found at {relative_path}")
    
    return FileResponse(file_path, media_type="audio/wav")


@app.get("/api/audio/{sample_id}/spectrogram")
async def get_spectrogram(sample_id: str):
    """Get spectrogram image for audio sample"""
    if _cached_samples is None:
        raise HTTPException(status_code=503, detail="Dataset not loaded")
    
    sample = next((s for s in _cached_samples if s["id"] == sample_id), None)
    if not sample:
        raise HTTPException(status_code=404, detail="Sample not found")
    
    spectrogram_path = audio_processor.get_spectrogram_path(sample_id)
    if not os.path.exists(spectrogram_path):
        # Generate spectrogram on demand
        relative_path = sample.get("filePath", sample["filename"])
        file_path = os.path.join(DATASET_PATH, "audio_files", relative_path)
        audio_processor.generate_spectrogram(file_path, spectrogram_path)
    
    return FileResponse(spectrogram_path, media_type="image/png")


@app.get("/api/hotspots")
async def get_hotspots():
    """Get detected noise hotspot clusters"""
    if _cached_hotspots is None:
        raise HTTPException(status_code=503, detail="Analysis not complete")
    return {"hotspots": _cached_hotspots, "total": len(_cached_hotspots)}


@app.get("/api/forecast")
async def get_forecast():
    """Get noise level forecast data"""
    if _cached_forecast is None:
        raise HTTPException(status_code=503, detail="Forecast not available")
    return {"forecast": _cached_forecast}


@app.get("/api/anomalies")
async def get_anomalies():
    """Get detected anomalies"""
    if _cached_anomalies is None:
        raise HTTPException(status_code=503, detail="Analysis not complete")
    return {"anomalies": _cached_anomalies, "total": len(_cached_anomalies)}


@app.get("/api/stats")
async def get_overview_stats():
    """Get overview statistics"""
    if _cached_samples is None:
        raise HTTPException(status_code=503, detail="Dataset not loaded")
    
    import numpy as np
    
    db_levels = [s["decibelLevel"] for s in _cached_samples]
    classes = set(s["class"] for s in _cached_samples)
    durations = [s["duration"] for s in _cached_samples]
    
    return {
        "totalSamples": len(_cached_samples),
        "avgDecibel": round(np.mean(db_levels), 1),
        "maxDecibel": round(max(db_levels), 1),
        "minDecibel": round(min(db_levels), 1),
        "uniqueClasses": len(classes),
        "totalDuration": round(sum(durations), 1)
    }


@app.get("/api/distribution")
async def get_class_distribution():
    """Get distribution of sound classes"""
    if _cached_samples is None:
        raise HTTPException(status_code=503, detail="Dataset not loaded")
    
    import numpy as np
    from collections import defaultdict
    
    class_data = defaultdict(lambda: {"count": 0, "db_values": []})
    
    for sample in _cached_samples:
        cls = sample["class"]
        class_data[cls]["count"] += 1
        class_data[cls]["db_values"].append(sample["decibelLevel"])
    
    colors = [
        "#8b5cf6", "#06b6d4", "#10b981", "#f59e0b", 
        "#ef4444", "#ec4899", "#6366f1", "#84cc16",
        "#f97316", "#14b8a6"
    ]
    
    distribution = []
    for i, (cls, data) in enumerate(class_data.items()):
        distribution.append({
            "class": cls,
            "count": data["count"],
            "avgDecibel": round(np.mean(data["db_values"]), 1),
            "color": colors[i % len(colors)]
        })
    
    return {"distribution": distribution}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
