import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../api';
import './McpQuery.css';

function McpQuery() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [thresholds, setThresholds] = useState([]);
  const [showThresholdForm, setShowThresholdForm] = useState(false);

  // Example queries for quick selection
  const exampleQueries = [
    "What is the CPU usage of platform-api?",
    "Show me request count for production services",
    "What is the error rate in the last hour?",
    "Show me memory usage across all pods",
    "What is the 95th percentile latency?"
  ];

  // Threshold form state
  const [thresholdForm, setThresholdForm] = useState({
    name: '',
    metric: '',
    query: '',
    warningThreshold: '',
    criticalThreshold: '',
    comparison: '>'
  });

  useEffect(() => {
    fetchThresholds();
  }, []);

  const fetchThresholds = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/mcp/thresholds`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setThresholds(data.thresholds || []);
      }
    } catch (err) {
      console.error('Failed to fetch thresholds:', err);
    }
  };

  const handleQuery = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResults(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/mcp/query`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ question: query })
      });

      if (!response.ok) {
        throw new Error('Query failed');
      }

      const data = await response.json();
      setResults(data);
    } catch (err) {
      setError(err.message || 'Failed to execute query');
    } finally {
      setLoading(false);
    }
  };

  const handleAddThreshold = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${API_BASE_URL}/api/mcp/threshold`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          ...thresholdForm,
          warningThreshold: parseFloat(thresholdForm.warningThreshold),
          criticalThreshold: parseFloat(thresholdForm.criticalThreshold)
        })
      });

      if (!response.ok) {
        throw new Error('Failed to add threshold');
      }

      // Reset form and refresh list
      setThresholdForm({
        name: '',
        metric: '',
        query: '',
        warningThreshold: '',
        criticalThreshold: '',
        comparison: '>'
      });
      setShowThresholdForm(false);
      fetchThresholds();
      alert('Threshold added successfully!');
    } catch (err) {
      setError(err.message || 'Failed to add threshold');
    } finally {
      setLoading(false);
    }
  };

  const handleExampleClick = (example) => {
    setQuery(example);
  };

  return (
    <div className="mcp-query-container">
      <div className="mcp-header">
        <h1>🤖 MCP Metrics Query</h1>
        <p className="mcp-subtitle">
          Ask questions about your metrics in natural language
        </p>
      </div>

      <div className="mcp-content">
        {/* Query Section */}
        <div className="query-section">
          <div className="card">
            <h2>Query Metrics</h2>
            
            <div className="example-queries">
              <p><strong>Try these examples:</strong></p>
              <div className="example-buttons">
                {exampleQueries.map((example, idx) => (
                  <button
                    key={idx}
                    className="example-btn"
                    onClick={() => handleExampleClick(example)}
                  >
                    {example}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleQuery} className="query-form">
              <div className="form-group">
                <textarea
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Ask a question about your metrics..."
                  rows="3"
                  required
                />
              </div>

              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? '⏳ Querying...' : '🔍 Execute Query'}
              </button>
            </form>

            {error && (
              <div className="error-message">
                ❌ {error}
              </div>
            )}

            {results && (
              <div className="results-container">
                <h3>Results</h3>
                {results.promql && (
                  <div className="promql-query">
                    <strong>Generated PromQL:</strong>
                    <code>{results.promql}</code>
                  </div>
                )}
                <div className="results-data">
                  <pre>{JSON.stringify(results.data, null, 2)}</pre>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Threshold Monitoring Section */}
        <div className="threshold-section">
          <div className="card">
            <div className="card-header">
              <h2>Threshold Monitoring</h2>
              <button
                className="btn-secondary"
                onClick={() => setShowThresholdForm(!showThresholdForm)}
              >
                {showThresholdForm ? '❌ Cancel' : '➕ Add Threshold'}
              </button>
            </div>

            {showThresholdForm && (
              <form onSubmit={handleAddThreshold} className="threshold-form">
                <div className="form-row">
                  <div className="form-group">
                    <label>Alert Name *</label>
                    <input
                      type="text"
                      value={thresholdForm.name}
                      onChange={(e) => setThresholdForm({...thresholdForm, name: e.target.value})}
                      placeholder="High CPU Alert"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Metric Name *</label>
                    <input
                      type="text"
                      value={thresholdForm.metric}
                      onChange={(e) => setThresholdForm({...thresholdForm, metric: e.target.value})}
                      placeholder="cpu_usage"
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>PromQL Query *</label>
                  <input
                    type="text"
                    value={thresholdForm.query}
                    onChange={(e) => setThresholdForm({...thresholdForm, query: e.target.value})}
                    placeholder='rate(cpu_usage[5m])'
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Warning Threshold *</label>
                    <input
                      type="number"
                      step="0.01"
                      value={thresholdForm.warningThreshold}
                      onChange={(e) => setThresholdForm({...thresholdForm, warningThreshold: e.target.value})}
                      placeholder="70"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Critical Threshold *</label>
                    <input
                      type="number"
                      step="0.01"
                      value={thresholdForm.criticalThreshold}
                      onChange={(e) => setThresholdForm({...thresholdForm, criticalThreshold: e.target.value})}
                      placeholder="90"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Comparison</label>
                    <select
                      value={thresholdForm.comparison}
                      onChange={(e) => setThresholdForm({...thresholdForm, comparison: e.target.value})}
                    >
                      <option value=">">Greater than (&gt;)</option>
                      <option value="<">Less than (&lt;)</option>
                      <option value=">=">Greater or equal (≥)</option>
                      <option value="<=">Less or equal (≤)</option>
                    </select>
                  </div>
                </div>

                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? '⏳ Adding...' : '✅ Add Threshold'}
                </button>
              </form>
            )}

            <div className="thresholds-list">
              {thresholds.length === 0 ? (
                <p className="no-data">No threshold rules configured yet.</p>
              ) : (
                <table className="thresholds-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Metric</th>
                      <th>Warning</th>
                      <th>Critical</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {thresholds.map((threshold, idx) => (
                      <tr key={idx}>
                        <td>{threshold.name}</td>
                        <td><code>{threshold.metric}</code></td>
                        <td>{threshold.warningThreshold}</td>
                        <td>{threshold.criticalThreshold}</td>
                        <td>
                          <span className={`status-badge ${threshold.status || 'ok'}`}>
                            {threshold.status === 'critical' ? '🔴 Critical' : 
                             threshold.status === 'warning' ? '🟡 Warning' : 
                             '🟢 OK'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default McpQuery;
