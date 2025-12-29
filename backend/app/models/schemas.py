"""
Pydantic schemas for API responses
"""

from pydantic import BaseModel
from typing import List, Optional, Tuple
from datetime import datetime


class AudioSample(BaseModel):
    id: str
    filename: str
    class_name: str  # 'class' is reserved in Python
    classId: int
    fold: int
    duration: float
    sampleRate: int
    decibelLevel: float
    latitude: float
    longitude: float
    timestamp: str
    mfccs: List[float]
    spectrogramUrl: Optional[str] = None


class HotspotCluster(BaseModel):
    id: int
    centroid: dict  # {"lat": float, "lng": float}
    avgDecibel: float
    sampleCount: int
    samples: List[str]
    polygon: List[Tuple[float, float]]


class ForecastPoint(BaseModel):
    timestamp: str
    actual: Optional[float]
    predicted: float
    confidenceLow: float
    confidenceHigh: float


class Anomaly(BaseModel):
    id: str
    filename: str
    decibelLevel: float
    severity: str  # 'low', 'medium', 'high', 'critical'
    class_name: str
    latitude: float
    longitude: float
    timestamp: str
    reason: str


class OverviewStats(BaseModel):
    totalSamples: int
    avgDecibel: float
    maxDecibel: float
    minDecibel: float
    uniqueClasses: int
    totalDuration: float


class ClassDistribution(BaseModel):
    class_name: str
    count: int
    avgDecibel: float
    color: str
