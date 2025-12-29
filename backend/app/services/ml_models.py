"""
ML Models Service
Clustering, Forecasting, and Anomaly Detection
"""

import numpy as np
from datetime import datetime, timedelta
from typing import List, Dict, Any
from collections import defaultdict

from sklearn.cluster import KMeans, DBSCAN
from sklearn.ensemble import IsolationForest, RandomForestRegressor
from sklearn.preprocessing import StandardScaler
from scipy.spatial import ConvexHull


class MLModels:
    """ML models for noise analysis"""
    
    def __init__(self):
        self.scaler = StandardScaler()
    
    def detect_hotspots(
        self, 
        samples: List[Dict[str, Any]], 
        n_clusters: int = 5,
        method: str = "kmeans"
    ) -> List[Dict[str, Any]]:
        """
        Detect noise hotspots using clustering
        
        Args:
            samples: List of audio sample dictionaries
            n_clusters: Number of clusters for KMeans
            method: "kmeans" or "dbscan"
        
        Returns:
            List of hotspot cluster dictionaries
        """
        if not samples:
            return []
        
        # Prepare features (lat, lng, dB)
        coords = np.array([
            [s["latitude"], s["longitude"], s["decibelLevel"]]
            for s in samples
        ])
        
        # Normalize
        coords_scaled = self.scaler.fit_transform(coords)
        
        # Cluster
        if method == "dbscan":
            clusterer = DBSCAN(eps=0.5, min_samples=5)
            labels = clusterer.fit_predict(coords_scaled)
        else:
            clusterer = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
            labels = clusterer.fit_predict(coords_scaled)
        
        # Build hotspot data
        clusters = defaultdict(lambda: {
            "coords": [],
            "db_values": [],
            "sample_ids": []
        })
        
        for i, label in enumerate(labels):
            if label == -1:  # Skip noise points from DBSCAN
                continue
            clusters[label]["coords"].append([
                samples[i]["latitude"],
                samples[i]["longitude"]
            ])
            clusters[label]["db_values"].append(samples[i]["decibelLevel"])
            clusters[label]["sample_ids"].append(samples[i]["id"])
        
        hotspots = []
        for cluster_id, data in clusters.items():
            coords_array = np.array(data["coords"])
            
            # Calculate centroid
            centroid = coords_array.mean(axis=0)
            
            # Calculate convex hull polygon
            polygon = self._get_cluster_polygon(coords_array)
            
            hotspots.append({
                "id": int(cluster_id),
                "centroid": {
                    "lat": round(centroid[0], 6),
                    "lng": round(centroid[1], 6)
                },
                "avgDecibel": round(np.mean(data["db_values"]), 1),
                "sampleCount": len(data["sample_ids"]),
                "samples": data["sample_ids"],
                "polygon": polygon
            })
        
        return sorted(hotspots, key=lambda x: x["avgDecibel"], reverse=True)
    
    def _get_cluster_polygon(self, coords: np.ndarray) -> List[List[float]]:
        """Get convex hull polygon for cluster"""
        if len(coords) < 3:
            # Return bounding box for small clusters
            lat_min, lng_min = coords.min(axis=0)
            lat_max, lng_max = coords.max(axis=0)
            return [
                [lat_min, lng_min],
                [lat_min, lng_max],
                [lat_max, lng_max],
                [lat_max, lng_min]
            ]
        
        try:
            hull = ConvexHull(coords)
            polygon = [
                [round(coords[i, 0], 6), round(coords[i, 1], 6)]
                for i in hull.vertices
            ]
            return polygon
        except Exception:
            # Fallback to bounding box
            lat_min, lng_min = coords.min(axis=0)
            lat_max, lng_max = coords.max(axis=0)
            return [
                [lat_min, lng_min],
                [lat_min, lng_max],
                [lat_max, lng_max],
                [lat_max, lng_min]
            ]
    
    def generate_forecast(
        self, 
        samples: List[Dict[str, Any]],
        forecast_hours: int = 24
    ) -> List[Dict[str, Any]]:
        """
        Generate noise level forecast using time-series analysis
        
        Args:
            samples: List of audio sample dictionaries
            forecast_hours: Number of hours to forecast
        
        Returns:
            List of forecast point dictionaries
        """
        if not samples:
            return []
        
        # Group samples by hour
        hourly_data = defaultdict(list)
        
        for sample in samples:
            try:
                ts = datetime.fromisoformat(sample["timestamp"].replace('Z', '+00:00'))
                hour_key = ts.replace(minute=0, second=0, microsecond=0)
                hourly_data[hour_key].append(sample["decibelLevel"])
            except Exception:
                continue
        
        # Calculate hourly averages
        sorted_hours = sorted(hourly_data.keys())
        if not sorted_hours:
            return []
        
        # Prepare training data
        X = []
        y = []
        
        for i, hour in enumerate(sorted_hours):
            # Features: hour of day, day of week, index
            features = [
                hour.hour,
                hour.weekday(),
                i
            ]
            X.append(features)
            y.append(np.mean(hourly_data[hour]))
        
        X = np.array(X)
        y = np.array(y)
        
        # Train model
        model = RandomForestRegressor(n_estimators=50, random_state=42)
        model.fit(X, y)
        
        # Generate historical + forecast points
        results = []
        
        # Add historical data
        for i, hour in enumerate(sorted_hours[-48:]):  # Last 48 hours
            avg_db = np.mean(hourly_data[hour])
            pred = model.predict([[hour.hour, hour.weekday(), len(sorted_hours) - 48 + i]])[0]
            
            results.append({
                "timestamp": hour.isoformat(),
                "actual": round(avg_db, 1),
                "predicted": round(pred, 1),
                "confidenceLow": round(pred - 5, 1),
                "confidenceHigh": round(pred + 5, 1)
            })
        
        # Add forecast
        last_hour = sorted_hours[-1] if sorted_hours else datetime.now()
        for i in range(1, forecast_hours + 1):
            future_hour = last_hour + timedelta(hours=i)
            features = [future_hour.hour, future_hour.weekday(), len(sorted_hours) + i]
            pred = model.predict([features])[0]
            
            # Wider confidence interval for future predictions
            confidence_width = 3 + (i * 0.5)
            
            results.append({
                "timestamp": future_hour.isoformat(),
                "actual": None,
                "predicted": round(pred, 1),
                "confidenceLow": round(pred - confidence_width, 1),
                "confidenceHigh": round(pred + confidence_width, 1)
            })
        
        return results
    
    def detect_anomalies(
        self, 
        samples: List[Dict[str, Any]],
        contamination: float = 0.1
    ) -> List[Dict[str, Any]]:
        """
        Detect anomalous noise events using Isolation Forest
        
        Args:
            samples: List of audio sample dictionaries
            contamination: Expected proportion of outliers
        
        Returns:
            List of anomaly dictionaries
        """
        if not samples:
            return []
        
        # Prepare features
        features = np.array([
            [s["decibelLevel"], s["duration"]] + s["mfccs"][:5]
            for s in samples
        ])
        
        # Normalize
        features_scaled = StandardScaler().fit_transform(features)
        
        # Detect anomalies
        detector = IsolationForest(contamination=contamination, random_state=42)
        predictions = detector.fit_predict(features_scaled)
        scores = detector.decision_function(features_scaled)
        
        # Build anomaly list
        anomalies = []
        
        for i, (pred, score) in enumerate(zip(predictions, scores)):
            if pred == -1:  # Anomaly
                sample = samples[i]
                severity = self._calculate_severity(sample["decibelLevel"], score)
                reason = self._determine_reason(sample, score)
                
                anomalies.append({
                    "id": sample["id"],
                    "filename": sample["filename"],
                    "decibelLevel": sample["decibelLevel"],
                    "severity": severity,
                    "class": sample["class"],
                    "latitude": sample["latitude"],
                    "longitude": sample["longitude"],
                    "timestamp": sample["timestamp"],
                    "reason": reason
                })
        
        # Sort by severity
        severity_order = {"critical": 0, "high": 1, "medium": 2, "low": 3}
        return sorted(anomalies, key=lambda x: (severity_order[x["severity"]], -x["decibelLevel"]))
    
    def _calculate_severity(self, db_level: float, anomaly_score: float) -> str:
        """Calculate anomaly severity based on dB and score"""
        if db_level > 100 or anomaly_score < -0.3:
            return "critical"
        elif db_level > 90 or anomaly_score < -0.2:
            return "high"
        elif db_level > 80 or anomaly_score < -0.1:
            return "medium"
        else:
            return "low"
    
    def _determine_reason(self, sample: Dict[str, Any], score: float) -> str:
        """Determine reason for anomaly classification"""
        reasons = []
        
        if sample["decibelLevel"] > 90:
            reasons.append(f"Unusually high noise level ({sample['decibelLevel']} dB)")
        
        if sample["duration"] < 0.5:
            reasons.append("Very short duration event")
        elif sample["duration"] > 3:
            reasons.append("Prolonged noise event")
        
        if score < -0.2:
            reasons.append("Unusual acoustic pattern detected")
        
        if not reasons:
            reasons.append("Statistical outlier in feature space")
        
        return "; ".join(reasons)
