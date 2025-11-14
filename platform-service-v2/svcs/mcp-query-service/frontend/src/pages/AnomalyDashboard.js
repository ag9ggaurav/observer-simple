import React, { useState, useEffect } from 'react';
import { detectAnomalies, getAnomalyHistory, listMetrics } from '../api';
import TimeSeriesChart from '../components/TimeSeriesChart';
import LoadingSpinner from '../components/LoadingSpinner';
import './AnomalyDashboard.css';

function AnomalyDashboard() {
  const [metrics, setMetrics] = useState([]);
  const [selectedMetric, setSelectedMetric] = useState('');
  const [timeRange, setTimeRange] = useState('1h');
  const [algorithm, setAlgorithm] = useState('isolation_forest');
  const [sensitivity, setSensitivity] = useState(0.1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [detectionResult, setDetectionResult] = useState(null);
  const [history, setHistory] = useState([]);

  const algorithms = [
    { value: 'isolation_forest', label: 'Isolation Forest (ML)' },
    { value: 'statistical', label: 'Statistical (Z-score)' },
    { value: 'prophet', label: 'Prophet (Time Series)' }
  ];

  const timeRanges = [
    { value: '15m', label: '15 minutes' },
    { value: '1h', label: '1 hour' },
    { value: '6h', label: '6 hours' },
    { value: '24h', label: '24 hours' },
    { value: '7d', label: '7 days' }
  ];

  useEffect(() => {
    fetchMetrics();
    fetchHistory();
  }, []);

  const fetchMetrics = async () => {
    try {
      const response = await listMetrics(null, 500);
      setMetrics(response.data.metrics || []);
    } catch (err) {
      console.error('Failed to fetch metrics:', err);
    }
  };

  const fetchHistory = async () => {
    try {
      const response = await getAnomalyHistory(null, null, 20);
      setHistory(response.data.results || response.data.history || []);
    } catch (err) {
      console.error('Failed to fetch history:', err);
    }
  };

  const handleDetect = async () => {
    if (!selectedMetric) {
      setError('Please select a metric');
      return;
    }

    setLoading(true);
    setError('');
    setDetectionResult(null);

    try {
      const response = await detectAnomalies(selectedMetric, timeRange, algorithm, sensitivity);
      setDetectionResult(response.data);
      fetchHistory(); // Refresh history after detection
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to detect anomalies');
    } finally {
      setLoading(false);
    }
  };

  const getAlgorithmIcon = (alg) => {
    switch (alg) {
      case 'isolation_forest': return '🌲';
      case 'statistical': return '📊';
      case 'prophet': return '🔮';
      default: return '🤖';
    }
  };

  const getSeverityBadge = (percentage) => {
    if (percentage > 10) return { class: 'critical', label: 'Critical' };
    if (percentage > 5) return { class: 'warning', label: 'Warning' };
    return { class: 'normal', label: 'Normal' };
  };

  return (
    <div className="anomaly-dashboard">
      <div className="dashboard-header">
        <h1>🔍 Anomaly Detection</h1>
        <p className="subtitle">
          Detect anomalies in your metrics using machine learning and statistical methods
        </p>
      </div>

      <div className="dashboard-content">
        <div className="detection-panel">
          <div className="card">
            <h2>Configure Detection</h2>
            
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="metric-select">Metric *</label>
                <select
                  id="metric-select"
                  value={selectedMetric}
                  onChange={(e) => setSelectedMetric(e.target.value)}
                  className="form-select"
                >
                  <option value="">Select a metric...</option>
                  {metrics.map((metric, idx) => (
                    <option key={idx} value={metric}>{metric}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="time-range-select">Time Range</label>
                <select
                  id="time-range-select"
                  value={timeRange}
                  onChange={(e) => setTimeRange(e.target.value)}
                  className="form-select"
                >
                  {timeRanges.map((range) => (
                    <option key={range.value} value={range.value}>
                      {range.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="algorithm-select">Detection Algorithm</label>
                <select
                  id="algorithm-select"
                  value={algorithm}
                  onChange={(e) => setAlgorithm(e.target.value)}
                  className="form-select"
                >
                  {algorithms.map((alg) => (
                    <option key={alg.value} value={alg.value}>
                      {getAlgorithmIcon(alg.value)} {alg.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="sensitivity-slider">
                  Sensitivity: {sensitivity.toFixed(2)}
                </label>
                <input
                  id="sensitivity-slider"
                  type="range"
                  min="0.01"
                  max="0.5"
                  step="0.01"
                  value={sensitivity}
                  onChange={(e) => setSensitivity(parseFloat(e.target.value))}
                  className="sensitivity-slider"
                />
                <div className="slider-labels">
                  <span>Less Sensitive</span>
                  <span>More Sensitive</span>
                </div>
              </div>
            </div>

            <button 
              onClick={handleDetect} 
              className="btn btn-primary btn-large"
              disabled={loading || !selectedMetric}
            >
              🔍 Detect Anomalies
            </button>
          </div>

          {loading && <LoadingSpinner message="Analyzing metric data..." />}

          {error && (
            <div className="error-box">
              <strong>❌ Error:</strong> {error}
            </div>
          )}

          {detectionResult && (
            <div className="card results-card">
              <h2>Detection Results</h2>
              
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon">📊</div>
                  <div className="stat-content">
                    <div className="stat-value">{detectionResult.data_points}</div>
                    <div className="stat-label">Data Points Analyzed</div>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon">⚠️</div>
                  <div className="stat-content">
                    <div className="stat-value">{detectionResult.anomalies_found}</div>
                    <div className="stat-label">Anomalies Detected</div>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon">📈</div>
                  <div className="stat-content">
                    <div className="stat-value">
                      {detectionResult.anomaly_percentage.toFixed(2)}%
                    </div>
                    <div className="stat-label">Anomaly Rate</div>
                  </div>
                </div>

                <div className="stat-card">
                  <div className={`stat-icon severity-${getSeverityBadge(detectionResult.anomaly_percentage).class}`}>
                    {getSeverityBadge(detectionResult.anomaly_percentage).class === 'critical' ? '🔴' : 
                     getSeverityBadge(detectionResult.anomaly_percentage).class === 'warning' ? '🟡' : '🟢'}
                  </div>
                  <div className="stat-content">
                    <div className="stat-value">
                      {getSeverityBadge(detectionResult.anomaly_percentage).label}
                    </div>
                    <div className="stat-label">Severity Level</div>
                  </div>
                </div>
              </div>

              {detectionResult.time_series && detectionResult.time_series.length > 0 && (
                <TimeSeriesChart
                  data={detectionResult.time_series}
                  anomalyIndices={detectionResult.anomaly_indices || []}
                  title={`${selectedMetric} - Anomaly Detection`}
                />
              )}

              {detectionResult.anomaly_points && detectionResult.anomaly_points.length > 0 && (
                <div className="anomaly-table-section">
                  <h3>Detected Anomaly Points</h3>
                  <table className="anomaly-table">
                    <thead>
                      <tr>
                        <th>Timestamp</th>
                        <th>Value</th>
                        <th>Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detectionResult.anomaly_points.slice(0, 20).map((point, idx) => (
                        <tr key={idx}>
                          <td>{new Date(point.timestamp).toLocaleString()}</td>
                          <td className="value-cell">{point.value.toFixed(4)}</td>
                          <td>
                            <span className="score-badge">
                              {point.score.toFixed(4)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {detectionResult.anomaly_points.length > 20 && (
                    <p className="table-footer">
                      Showing 20 of {detectionResult.anomaly_points.length} anomalies
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="history-panel">
          <div className="card">
            <h2>📜 Detection History</h2>
            
            {history.length === 0 ? (
              <div className="no-data">
                <p>No detection history yet</p>
                <small>Run anomaly detection to see results here</small>
              </div>
            ) : (
              <div className="history-list">
                {history.map((record, idx) => {
                  const severity = getSeverityBadge(record.anomaly_percentage);
                  return (
                    <div key={idx} className="history-item">
                      <div className="history-header">
                        <span className="history-metric">
                          {getAlgorithmIcon(record.algorithm)} {record.metric_name}
                        </span>
                        <span className={`severity-badge ${severity.class}`}>
                          {severity.label}
                        </span>
                      </div>
                      <div className="history-details">
                        <span className="detail-item">
                          <strong>Range:</strong> {record.time_range}
                        </span>
                        <span className="detail-item">
                          <strong>Anomalies:</strong> {record.anomalies_found}
                        </span>
                        <span className="detail-item">
                          <strong>Rate:</strong> {record.anomaly_percentage.toFixed(2)}%
                        </span>
                      </div>
                      <div className="history-timestamp">
                        {new Date(record.timestamp).toLocaleString()}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AnomalyDashboard;
