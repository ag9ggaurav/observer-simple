import React, { useState } from 'react';
import { translateNaturalLanguage, executeQuery } from '../api';
import MetricsBrowser from '../components/MetricsBrowser';
import LoadingSpinner from '../components/LoadingSpinner';
import './QueryInterface.css';

function QueryInterface() {
  const [naturalLanguageQuery, setNaturalLanguageQuery] = useState('');
  const [promqlQuery, setPromqlQuery] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [translatedPromql, setTranslatedPromql] = useState('');
  const [selectedMetric, setSelectedMetric] = useState(null);

  const exampleQueries = [
    "Show CPU usage for all nodes",
    "What is the memory consumption over the last hour?",
    "Show request rate for all services",
    "What is the 95th percentile latency?",
    "Show error rate in the last 5 minutes"
  ];

  const handleTranslate = async () => {
    if (!naturalLanguageQuery.trim()) return;

    setLoading(true);
    setError('');
    setResults(null);

    try {
      const response = await translateNaturalLanguage(naturalLanguageQuery, false);
      setTranslatedPromql(response.data.promql);
      setPromqlQuery(response.data.promql);
      
      // Show explanation if available
      if (response.data.explanation) {
        console.log('Query explanation:', response.data.explanation);
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to translate query');
    } finally {
      setLoading(false);
    }
  };

  const handleExecute = async () => {
    if (!promqlQuery.trim()) return;

    setLoading(true);
    setError('');
    setResults(null);

    try {
      const response = await executeQuery(promqlQuery);
      setResults(response.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to execute query');
    } finally {
      setLoading(false);
    }
  };

  const handleTranslateAndExecute = async () => {
    if (!naturalLanguageQuery.trim()) return;

    setLoading(true);
    setError('');
    setResults(null);

    try {
      const response = await translateNaturalLanguage(naturalLanguageQuery, true);
      setTranslatedPromql(response.data.promql);
      setPromqlQuery(response.data.promql);
      
      if (response.data.result) {
        setResults(response.data.result);
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to translate and execute query');
    } finally {
      setLoading(false);
    }
  };

  const handleExampleClick = (example) => {
    setNaturalLanguageQuery(example);
  };

  const handleMetricSelect = (metric) => {
    setSelectedMetric(metric);
    setPromqlQuery(metric);
  };

  const formatResults = (data) => {
    if (!data || !data.data) return null;

    const resultType = data.data.resultType;
    const result = data.data.result;

    if (resultType === 'vector') {
      return (
        <table className="results-table">
          <thead>
            <tr>
              <th>Labels</th>
              <th>Value</th>
            </tr>
          </thead>
          <tbody>
            {result.map((item, idx) => (
              <tr key={idx}>
                <td>
                  <code>{JSON.stringify(item.metric)}</code>
                </td>
                <td className="value-cell">{item.value[1]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    }

    if (resultType === 'matrix') {
      return (
        <div className="matrix-results">
          {result.map((series, idx) => (
            <div key={idx} className="series-card">
              <div className="series-labels">
                <code>{JSON.stringify(series.metric)}</code>
              </div>
              <table className="values-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Value</th>
                  </tr>
                </thead>
                <tbody>
                  {series.values.slice(0, 10).map((value, vIdx) => (
                    <tr key={vIdx}>
                      <td>{new Date(value[0] * 1000).toLocaleString()}</td>
                      <td>{value[1]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {series.values.length > 10 && (
                <p className="more-values">
                  ... and {series.values.length - 10} more values
                </p>
              )}
            </div>
          ))}
        </div>
      );
    }

    return <pre>{JSON.stringify(data, null, 2)}</pre>;
  };

  return (
    <div className="query-interface">
      <div className="query-main">
        <div className="query-section">
          <h2>🤖 Natural Language Query</h2>
          
          <div className="example-queries">
            <p className="example-label"><strong>Try these examples:</strong></p>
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

          <div className="query-input-section">
            <textarea
              value={naturalLanguageQuery}
              onChange={(e) => setNaturalLanguageQuery(e.target.value)}
              placeholder="Ask a question about your metrics in plain English..."
              rows="3"
              className="query-textarea"
            />
            <div className="query-actions">
              <button 
                onClick={handleTranslate} 
                className="btn btn-secondary"
                disabled={loading || !naturalLanguageQuery.trim()}
              >
                🔄 Translate to PromQL
              </button>
              <button 
                onClick={handleTranslateAndExecute} 
                className="btn btn-primary"
                disabled={loading || !naturalLanguageQuery.trim()}
              >
                ⚡ Translate & Execute
              </button>
            </div>
          </div>
        </div>

        <div className="promql-section">
          <h2>📝 PromQL Query</h2>
          <textarea
            value={promqlQuery}
            onChange={(e) => setPromqlQuery(e.target.value)}
            placeholder="Enter PromQL query or translate from natural language above..."
            rows="3"
            className="query-textarea promql-textarea"
          />
          <button 
            onClick={handleExecute} 
            className="btn btn-primary"
            disabled={loading || !promqlQuery.trim()}
          >
            ▶️ Execute Query
          </button>
        </div>

        {loading && <LoadingSpinner message="Processing query..." />}

        {error && (
          <div className="error-box">
            <strong>❌ Error:</strong> {error}
          </div>
        )}

        {results && (
          <div className="results-section">
            <h2>📊 Query Results</h2>
            <div className="results-stats">
              <span className="stat-item">
                <strong>Status:</strong> {results.status}
              </span>
              {results.data?.resultType && (
                <span className="stat-item">
                  <strong>Type:</strong> {results.data.resultType}
                </span>
              )}
              {results.data?.result && (
                <span className="stat-item">
                  <strong>Results:</strong> {results.data.result.length}
                </span>
              )}
            </div>
            <div className="results-content">
              {formatResults(results)}
            </div>
          </div>
        )}
      </div>

      <div className="query-sidebar">
        <MetricsBrowser 
          onMetricSelect={handleMetricSelect}
          selectedMetric={selectedMetric}
        />
      </div>
    </div>
  );
}

export default QueryInterface;
