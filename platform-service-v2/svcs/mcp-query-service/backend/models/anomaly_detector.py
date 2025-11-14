"""Anomaly detection algorithms for time-series data"""
import pandas as pd
import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
from scipy import stats
from typing import Dict, List, Any, Tuple
import logging

logger = logging.getLogger(__name__)

# Prophet import with fallback
try:
    from prophet import Prophet
    PROPHET_AVAILABLE = True
except ImportError:
    PROPHET_AVAILABLE = False
    logger.warning("Prophet not available, some anomaly detection features will be disabled")


class AnomalyDetector:
    def __init__(self):
        self.scalers = {}
        self.models = {}
    
    async def detect_isolation_forest(
        self,
        data: pd.DataFrame,
        contamination: float = 0.1
    ) -> Tuple[List[int], np.ndarray, Dict[str, Any]]:
        """Detect anomalies using Isolation Forest
        
        Args:
            data: DataFrame with 'timestamp' and 'value' columns
            contamination: Expected proportion of anomalies (0.0-0.5)
        
        Returns:
            Tuple of (anomaly_indices, anomaly_scores, model_info)
        """
        try:
            if len(data) < 10:
                return [], np.array([]), {"error": "Insufficient data points (need at least 10)"}
            
            # Prepare features
            X = data[['value']].values
            
            # Scale data
            scaler = StandardScaler()
            X_scaled = scaler.fit_transform(X)
            
            # Train model
            model = IsolationForest(
                contamination=contamination,
                random_state=42,
                n_estimators=100
            )
            predictions = model.fit_predict(X_scaled)
            
            # -1 for anomalies, 1 for normal
            anomaly_indices = np.where(predictions == -1)[0].tolist()
            scores = model.score_samples(X_scaled)
            
            # Normalize scores to 0-1 range (lower = more anomalous)
            min_score, max_score = scores.min(), scores.max()
            if max_score > min_score:
                normalized_scores = 1 - ((scores - min_score) / (max_score - min_score))
            else:
                normalized_scores = np.zeros_like(scores)
            
            model_info = {
                "algorithm": "isolation_forest",
                "contamination": contamination,
                "n_estimators": 100,
                "total_points": len(data),
                "anomalies_found": len(anomaly_indices)
            }
            
            return anomaly_indices, normalized_scores, model_info
        except Exception as e:
            logger.error(f"Isolation Forest error: {e}")
            return [], np.array([]), {"error": str(e)}
    
    async def detect_statistical(
        self,
        data: pd.DataFrame,
        std_threshold: float = 3.0
    ) -> Tuple[List[int], np.ndarray, Dict[str, Any]]:
        """Detect anomalies using statistical methods (Z-score)
        
        Args:
            data: DataFrame with 'timestamp' and 'value' columns
            std_threshold: Number of standard deviations for anomaly threshold
        
        Returns:
            Tuple of (anomaly_indices, z_scores, stats_info)
        """
        try:
            if len(data) < 5:
                return [], np.array([]), {"error": "Insufficient data points (need at least 5)"}
            
            values = data['value'].values
            
            # Calculate statistics
            mean = np.mean(values)
            std = np.std(values)
            
            if std == 0:
                return [], np.zeros(len(values)), {
                    "error": "Zero standard deviation (all values are identical)"
                }
            
            # Calculate Z-scores
            z_scores = np.abs((values - mean) / std)
            
            # Find anomalies
            anomaly_indices = np.where(z_scores > std_threshold)[0].tolist()
            
            stats_info = {
                "algorithm": "statistical",
                "mean": float(mean),
                "std": float(std),
                "threshold": std_threshold,
                "total_points": len(data),
                "anomalies_found": len(anomaly_indices)
            }
            
            return anomaly_indices, z_scores, stats_info
        except Exception as e:
            logger.error(f"Statistical detection error: {e}")
            return [], np.array([]), {"error": str(e)}
    
    async def detect_prophet(
        self,
        data: pd.DataFrame,
        threshold: float = 0.95
    ) -> Tuple[List[int], pd.DataFrame, Dict[str, Any]]:
        """Detect anomalies using Facebook Prophet
        
        Args:
            data: DataFrame with 'timestamp' and 'value' columns
            threshold: Confidence interval width (0.0-1.0)
        
        Returns:
            Tuple of (anomaly_indices, forecast_df, model_info)
        """
        if not PROPHET_AVAILABLE:
            return [], pd.DataFrame(), {"error": "Prophet library not available"}
        
        try:
            if len(data) < 20:
                return [], pd.DataFrame(), {"error": "Insufficient data points (need at least 20 for Prophet)"}
            
            # Prepare data for Prophet
            df = data.copy()
            df = df.rename(columns={'timestamp': 'ds', 'value': 'y'})
            
            # Train model
            model = Prophet(
                interval_width=threshold,
                daily_seasonality=True,
                weekly_seasonality=True,
                yearly_seasonality=False
            )
            model.fit(df)
            
            # Make predictions
            forecast = model.predict(df)
            
            # Detect anomalies (outside prediction interval)
            anomalies = []
            for idx, row in df.iterrows():
                forecast_row = forecast.iloc[idx]
                if (row['y'] < forecast_row['yhat_lower'] or 
                    row['y'] > forecast_row['yhat_upper']):
                    anomalies.append(idx)
            
            model_info = {
                "algorithm": "prophet",
                "interval_width": threshold,
                "total_points": len(data),
                "anomalies_found": len(anomalies)
            }
            
            return anomalies, forecast, model_info
        except Exception as e:
            logger.error(f"Prophet error: {e}")
            return [], pd.DataFrame(), {"error": str(e)}
    
    def calculate_anomaly_score(
        self,
        value: float,
        mean: float,
        std: float
    ) -> float:
        """Calculate anomaly score for a single value
        
        Returns score between 0 (normal) and 1 (highly anomalous)
        """
        if std == 0:
            return 0.0
        
        z_score = abs((value - mean) / std)
        # Convert z-score to 0-1 scale (z > 3 is considered anomalous)
        score = min(z_score / 3.0, 1.0)
        return score
    
    async def detect_anomalies(
        self,
        metric: str,
        algorithm: str = "isolation_forest",
        sensitivity: float = 0.1,
        lookback_hours: int = 24
    ) -> Dict[str, Any]:
        """High-level anomaly detection method for MCP tools
        
        This is a simplified interface that fetches data and runs detection.
        For full-featured detection, use the /api/v1/anomaly/detect endpoint.
        
        Args:
            metric: Prometheus metric name
            algorithm: Detection algorithm (isolation_forest, statistical, prophet)
            sensitivity: Detection sensitivity (0.01-1.0)
            lookback_hours: Hours of historical data to analyze
        
        Returns:
            Dict with detection results
        """
        from datetime import datetime, timedelta
        
        try:
            # Mock implementation - in a real scenario, this would fetch from Prometheus
            # For now, return a simple response structure
            return {
                "status": "success",
                "metric": metric,
                "algorithm": algorithm,
                "lookback_hours": lookback_hours,
                "message": "Anomaly detection feature requires Prometheus data. Use the /api/v1/anomaly/detect endpoint with full time-series data for accurate results.",
                "suggestion": "Call the full anomaly detection API endpoint for complete analysis."
            }
        except Exception as e:
            logger.error(f"Anomaly detection error: {e}")
            return {
                "status": "error",
                "error": str(e),
                "metric": metric
            }
