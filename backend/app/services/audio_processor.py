"""
Audio Processing Service
Extracts features from audio files using librosa
"""

import os
import uuid
import hashlib
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional

import numpy as np
import pandas as pd
import librosa
import matplotlib
matplotlib.use('Agg')  # Non-interactive backend
import matplotlib.pyplot as plt


class AudioProcessor:
    """Process audio files and extract features"""
    
    # UrbanSound8K class mapping
    CLASS_NAMES = {
        0: "air_conditioner",
        1: "car_horn",
        2: "children_playing",
        3: "dog_bark",
        4: "drilling",
        5: "engine_idling",
        6: "gun_shot",
        7: "jackhammer",
        8: "siren",
        9: "street_music"
    }
    
    # Major Indian metropolitan cities with coordinates
    INDIAN_CITIES = {
        0: {"name": "Mumbai", "lat": 19.0760, "lng": 72.8777},
        1: {"name": "Delhi", "lat": 28.7041, "lng": 77.1025},
        2: {"name": "Bangalore", "lat": 12.9716, "lng": 77.5946},
        3: {"name": "Hyderabad", "lat": 17.3850, "lng": 78.4867},
        4: {"name": "Chennai", "lat": 13.0827, "lng": 80.2707},
        5: {"name": "Kolkata", "lat": 22.5726, "lng": 88.3639},
        6: {"name": "Pune", "lat": 18.5204, "lng": 73.8567},
        7: {"name": "Ahmedabad", "lat": 23.0225, "lng": 72.5714},
        8: {"name": "Jaipur", "lat": 26.9124, "lng": 75.7873},
        9: {"name": "Surat", "lat": 21.1702, "lng": 72.8311}
    }
    
    def __init__(self, dataset_path: str):
        self.dataset_path = dataset_path
        self.audio_folder = os.path.join(dataset_path, "audio_files")
        self.metadata_path = os.path.join(dataset_path, "metadata.csv")
        self.spectrograms_folder = os.path.join(dataset_path, "spectrograms")
        
        # Create spectrograms folder if needed
        os.makedirs(self.spectrograms_folder, exist_ok=True)
    
    def process_dataset(self) -> List[Dict[str, Any]]:
        """Load metadata and process all audio files"""
        samples = []
        
        # Check if metadata exists
        if not os.path.exists(self.metadata_path):
            print(f"Metadata file not found: {self.metadata_path}")
            return samples
        
        # Load metadata CSV
        # UrbanSound8K metadata columns: slice_file_name, fsID, start, end, salience, fold, classID, class
        try:
            df = pd.read_csv(self.metadata_path)
            print(f"Loaded metadata with {len(df)} entries")
        except Exception as e:
            print(f"Error loading metadata: {e}")
            return samples
        
        # Determine column names (handle different CSV formats)
        filename_col = self._find_column(df, ['slice_file_name', 'filename', 'file_name', 'file'])
        class_id_col = self._find_column(df, ['classID', 'class_id', 'classid', 'label_id'])
        class_name_col = self._find_column(df, ['class', 'class_name', 'label', 'category'])
        fold_col = self._find_column(df, ['fold', 'fold_number'])
        
        if not filename_col:
            print("Could not find filename column in metadata")
            return samples
        
        # Process each audio file
        base_timestamp = datetime.now() - timedelta(days=30)
        
        for idx, row in df.iterrows():
            filename = row[filename_col]
            file_path = os.path.join(self.audio_folder, filename)
            relative_path = filename  # Default to just filename
            
            if not os.path.exists(file_path):
                # Try looking in fold subfolders (UrbanSound8K structure)
                if fold_col and fold_col in row:
                    fold_num = row[fold_col]
                    fold_path = os.path.join(self.audio_folder, f"fold{fold_num}", filename)
                    if os.path.exists(fold_path):
                        file_path = fold_path
                        relative_path = f"fold{fold_num}/{filename}"  # Store relative path with fold
                    else:
                        continue
                else:
                    continue
            
            try:
                sample = self._process_audio_file(
                    file_path=file_path,
                    filename=filename,
                    relative_path=relative_path,
                    class_id=int(row[class_id_col]) if class_id_col else 0,
                    class_name=row[class_name_col] if class_name_col else "unknown",
                    fold=int(row[fold_col]) if fold_col else 1,
                    index=idx,
                    base_timestamp=base_timestamp
                )
                samples.append(sample)
                
                if (idx + 1) % 100 == 0:
                    print(f"Processed {idx + 1}/{len(df)} files")
                    
            except Exception as e:
                print(f"Error processing {filename}: {e}")
                continue
        
        print(f"Successfully processed {len(samples)} audio files")
        return samples
    
    def _find_column(self, df: pd.DataFrame, possible_names: List[str]) -> Optional[str]:
        """Find column by possible names"""
        for name in possible_names:
            if name in df.columns:
                return name
            # Case-insensitive search
            for col in df.columns:
                if col.lower() == name.lower():
                    return col
        return None
    
    def _process_audio_file(
        self,
        file_path: str,
        filename: str,
        relative_path: str,
        class_id: int,
        class_name: str,
        fold: int,
        index: int,
        base_timestamp: datetime
    ) -> Dict[str, Any]:
        """Extract features from a single audio file"""
        
        # Load audio file
        y, sr = librosa.load(file_path, sr=None)
        duration = librosa.get_duration(y=y, sr=sr)
        
        # Extract features
        db_level = self._calculate_decibel(y)
        mfccs = self._extract_mfccs(y, sr)
        
        # Generate synthetic coordinates
        lat, lng = self._generate_coordinates(class_id, index)
        
        # Generate timestamp
        timestamp = base_timestamp + timedelta(
            hours=index % 720,  # Spread over 30 days
            minutes=np.random.randint(0, 60)
        )
        
        # Generate unique ID
        sample_id = hashlib.md5(filename.encode()).hexdigest()[:12]
        
        return {
            "id": sample_id,
            "filename": filename,
            "filePath": relative_path,  # Store relative path for file serving
            "class": class_name if class_name else self.CLASS_NAMES.get(class_id, "unknown"),
            "classId": class_id,
            "fold": fold,
            "duration": round(duration, 2),
            "sampleRate": sr,
            "decibelLevel": round(db_level, 1),
            "latitude": lat,
            "longitude": lng,
            "timestamp": timestamp.isoformat(),
            "mfccs": mfccs.tolist()
        }
    
    def _calculate_decibel(self, y: np.ndarray) -> float:
        """Calculate approximate decibel level from audio signal"""
        # RMS energy
        rms = np.sqrt(np.mean(y**2))
        
        # Convert to decibels (with reference)
        if rms > 0:
            db = 20 * np.log10(rms) + 80  # Offset to get realistic dB values
        else:
            db = 0
        
        # Clamp to realistic range
        return max(30, min(120, db))
    
    def _extract_mfccs(self, y: np.ndarray, sr: int, n_mfcc: int = 13) -> np.ndarray:
        """Extract MFCC coefficients"""
        mfccs = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=n_mfcc)
        # Return mean of each coefficient
        return np.mean(mfccs, axis=1)
    
    def _generate_coordinates(self, class_id: int, index: int) -> tuple:
        """Generate synthetic coordinates by randomly selecting an Indian city.

        The city is randomly chosen from `INDIAN_CITIES` and a small random
        offset (~1–2 km radius) is applied to disperse points within the city.
        Seeding uses `index` to keep coordinates deterministic per sample.
        """
        # Use index-based seed for deterministic randomness per sample
        np.random.seed(index)

        # Randomly pick a city from the available list
        city_idx = np.random.choice(list(self.INDIAN_CITIES.keys()))
        city = self.INDIAN_CITIES[city_idx]

        # Apply small random spread within the city
        lat = city["lat"] + np.random.normal(0, 0.01)
        lng = city["lng"] + np.random.normal(0, 0.01)

        return round(lat, 6), round(lng, 6)
    
    def generate_spectrogram(self, audio_path: str, output_path: str) -> str:
        """Generate and save spectrogram image"""
        y, sr = librosa.load(audio_path, sr=None)
        
        # Create mel spectrogram
        S = librosa.feature.melspectrogram(y=y, sr=sr, n_mels=128)
        S_dB = librosa.power_to_db(S, ref=np.max)
        
        # Create figure
        fig, ax = plt.subplots(figsize=(10, 4))
        img = librosa.display.specshow(
            S_dB, 
            sr=sr, 
            x_axis='time', 
            y_axis='mel',
            ax=ax,
            cmap='viridis'
        )
        fig.colorbar(img, ax=ax, format='%+2.0f dB')
        ax.set_title('Mel Spectrogram')
        
        # Save
        plt.savefig(output_path, dpi=100, bbox_inches='tight')
        plt.close(fig)
        
        return output_path
    
    def get_spectrogram_path(self, sample_id: str) -> str:
        """Get path for spectrogram image"""
        return os.path.join(self.spectrograms_folder, f"{sample_id}.png")
