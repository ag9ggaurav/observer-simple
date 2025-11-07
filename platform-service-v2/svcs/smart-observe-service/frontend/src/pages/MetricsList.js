import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getMetrics, deleteMetric, updateMetric, approveMetric, triggerSync } from '../api';

function MetricsList() {
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    fetchMetrics();
  }, []);

  const fetchMetrics = async () => {
    try {
      const response = await getMetrics();
      setMetrics(response.data.metrics || []);
    } catch (err) {
      setError('Failed to fetch metrics');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this metric?')) {
      return;
    }

    try {
      await deleteMetric(id);
      setMetrics(metrics.filter(m => m.id !== id));
    } catch (err) {
      alert('Failed to delete metric');
      console.error(err);
    }
  };

  const handleApprove = async (metric) => {
    try {
      const response = await approveMetric(metric.id, true);
      setMetrics(metrics.map(m => 
        m.id === metric.id ? { ...m, status: 'active' } : m
      ));
      alert(`✅ ${response.data.message}`);
      fetchMetrics(); // Refresh to get updated data
    } catch (err) {
      alert('Failed to approve metric: ' + (err.response?.data?.error || err.message));
      console.error(err);
    }
  };

  const handleSync = async (metricId = null) => {
    setSyncing(true);
    try {
      const response = await triggerSync(metricId);
      alert(`✅ ${response.data.message}\nSynced at: ${new Date(response.data.synced_at).toLocaleString()}`);
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.message;
      alert(`❌ Sync failed: ${errorMsg}`);
      console.error(err);
    } finally {
      setSyncing(false);
    }
  };

  const handleStatusToggle = async (metric) => {
    const newStatus = metric.status === 'active' ? 'pending' : 'active';
    
    try {
      await updateMetric(metric.id, { ...metric, status: newStatus });
      setMetrics(metrics.map(m => 
        m.id === metric.id ? { ...m, status: newStatus } : m
      ));
    } catch (err) {
      alert('Failed to update status');
      console.error(err);
    }
  };

  const filteredMetrics = filter === 'all' 
    ? metrics 
    : metrics.filter(m => m.status === filter);

  if (loading) {
    return <div className="loading">Loading metrics...</div>;
  }

  return (
    <div className="container" style={{ paddingTop: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      <button className="back-button" onClick={() => navigate('/smart-observe')}>
        ← Back to Smart Observe
      </button>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px', marginTop: '20px' }}>
        <h2>Metrics Catalog</h2>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button 
            onClick={() => handleSync()} 
            className="btn btn-info"
            disabled={syncing}
            title="Sync all active metrics to ConfigMap"
          >
            {syncing ? '⏳ Syncing...' : '🔄 Sync All Active'}
          </button>
          <button onClick={() => navigate('/smart-observe/onboard')} className="btn btn-success">
            ✨ New Metric
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card" style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button 
            className={`btn ${filter === 'all' ? 'btn-primary' : ''}`}
            onClick={() => setFilter('all')}
          >
            All ({metrics.length})
          </button>
          <button 
            className={`btn ${filter === 'active' ? 'btn-primary' : ''}`}
            onClick={() => setFilter('active')}
          >
            Active ({metrics.filter(m => m.status === 'active').length})
          </button>
          <button 
            className={`btn ${filter === 'pending' ? 'btn-primary' : ''}`}
            onClick={() => setFilter('pending')}
          >
            Pending ({metrics.filter(m => m.status === 'pending').length})
          </button>
          <button 
            className={`btn ${filter === 'deprecated' ? 'btn-primary' : ''}`}
            onClick={() => setFilter('deprecated')}
          >
            Deprecated ({metrics.filter(m => m.status === 'deprecated').length})
          </button>
        </div>
      </div>

      <div className="card">
        {filteredMetrics.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#7f8c8d', padding: '40px' }}>
            No metrics found. <a href="/onboard">Create your first metric</a>!
          </p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Metric Name</th>
                <th>Type</th>
                <th>Dimensions</th>
                <th>Cardinality</th>
                <th>Data Rate</th>
                <th>Est. Cost</th>
                <th>Team</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredMetrics.map((metric) => (
                <tr key={metric.id}>
                  <td>
                    <strong>{metric.name}</strong>
                    {metric.description && (
                      <div style={{ fontSize: '12px', color: '#7f8c8d', marginTop: '4px' }}>
                        {metric.description}
                      </div>
                    )}
                  </td>
                  <td>
                    <span style={{ 
                      padding: '4px 8px', 
                      background: '#ecf0f1', 
                      borderRadius: '4px',
                      fontSize: '12px'
                    }}>
                      {metric.type}
                    </span>
                  </td>
                  <td>
                    {Object.keys(metric.dimensions || {}).length > 0 ? (
                      <div style={{ fontSize: '12px' }}>
                        {Object.keys(metric.dimensions).join(', ')}
                      </div>
                    ) : (
                      <span style={{ color: '#95a5a6' }}>None</span>
                    )}
                  </td>
                  <td>{metric.cardinality || 'N/A'}</td>
                  <td>{metric.estimated_data_rate || 0} ev/s</td>
                  <td>
                    <strong>${metric.cost_estimate?.toFixed(2) || '0.00'}</strong>/mo
                  </td>
                  <td>{metric.team_id}</td>
                  <td>
                    <span 
                      className={`badge badge-${metric.status}`}
                      style={{ cursor: 'pointer' }}
                      onClick={() => handleStatusToggle(metric)}
                      title="Click to toggle status"
                    >
                      {metric.status}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      {metric.status === 'pending' && (
                        <button
                          onClick={() => handleApprove(metric)}
                          className="btn btn-success"
                          style={{ padding: '4px 10px', fontSize: '12px' }}
                          title="Approve and sync to ConfigMap"
                        >
                          ✓ Approve
                        </button>
                      )}
                      {metric.status === 'active' && (
                        <button
                          onClick={() => handleSync(metric.id)}
                          className="btn btn-info"
                          style={{ padding: '4px 10px', fontSize: '12px' }}
                          disabled={syncing}
                          title="Sync this metric to ConfigMap"
                        >
                          🔄 Sync
                        </button>
                      )}
                      <button
                        onClick={() => navigate(`/smart-observe/metrics/${metric.id}/edit`)}
                        className="btn"
                        style={{ padding: '4px 10px', fontSize: '12px' }}
                        title="Edit metric details"
                      >
                        ✏️ Edit
                      </button>
                      <button
                        onClick={() => handleDelete(metric.id)}
                        className="btn btn-danger"
                        style={{ padding: '4px 10px', fontSize: '12px' }}
                        title="Delete metric"
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {filteredMetrics.length > 0 && (
        <div style={{ marginTop: '20px', textAlign: 'right', color: '#7f8c8d', fontSize: '14px' }}>
          Total: {filteredMetrics.length} metrics | 
          Monthly Cost: ${filteredMetrics.reduce((sum, m) => sum + (m.cost_estimate || 0), 0).toFixed(2)}
        </div>
      )}
    </div>
  );
}

export default MetricsList;
