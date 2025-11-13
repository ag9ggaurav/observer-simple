import React, { useState, useEffect } from 'react';
import { listMetrics } from '../api';
import './MetricsBrowser.css';

function MetricsBrowser({ onMetricSelect, selectedMetric = null }) {
  const [metrics, setMetrics] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchPattern, setSearchPattern] = useState('');
  const [filteredMetrics, setFilteredMetrics] = useState([]);

  useEffect(() => {
    fetchMetrics();
  }, []);

  useEffect(() => {
    if (searchPattern) {
      const pattern = searchPattern.toLowerCase();
      setFilteredMetrics(
        metrics.filter(m => m.toLowerCase().includes(pattern))
      );
    } else {
      setFilteredMetrics(metrics);
    }
  }, [searchPattern, metrics]);

  const fetchMetrics = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await listMetrics(null, 500);
      setMetrics(response.data.metrics || []);
      setFilteredMetrics(response.data.metrics || []);
    } catch (err) {
      setError('Failed to load metrics');
      console.error('Error fetching metrics:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    fetchMetrics();
  };

  return (
    <div className="metrics-browser">
      <div className="metrics-browser-header">
        <h3>📊 Available Metrics</h3>
        <button onClick={handleRefresh} className="btn-icon" title="Refresh">
          🔄
        </button>
      </div>

      <div className="search-box">
        <input
          type="text"
          placeholder="Search metrics..."
          value={searchPattern}
          onChange={(e) => setSearchPattern(e.target.value)}
          className="search-input"
        />
      </div>

      {loading && <div className="metrics-loading">Loading metrics...</div>}
      
      {error && <div className="metrics-error">{error}</div>}

      <div className="metrics-list">
        {filteredMetrics.length === 0 && !loading && (
          <div className="no-metrics">
            {searchPattern ? 'No metrics match your search' : 'No metrics available'}
          </div>
        )}
        
        {filteredMetrics.map((metric, idx) => (
          <div
            key={idx}
            className={`metric-item ${selectedMetric === metric ? 'selected' : ''}`}
            onClick={() => onMetricSelect(metric)}
            title={metric}
          >
            <span className="metric-icon">📈</span>
            <span className="metric-name">{metric}</span>
          </div>
        ))}
      </div>

      <div className="metrics-footer">
        <small>
          Showing {filteredMetrics.length} of {metrics.length} metrics
        </small>
      </div>
    </div>
  );
}

export default MetricsBrowser;
