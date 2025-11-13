import React, { useState, useEffect } from 'react';
import {
  createAlert,
  listAlerts,
  getAlert,
  updateAlert,
  deleteAlert,
  checkAlert,
  getAlertHistory,
  listMetrics
} from '../api';
import LoadingSpinner from '../components/LoadingSpinner';
import './AlertManager.css';

function AlertManager() {
  const [alerts, setAlerts] = useState([]);
  const [metrics, setMetrics] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingAlert, setEditingAlert] = useState(null);
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [alertHistory, setAlertHistory] = useState([]);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterSeverity, setFilterSeverity] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    metric: '',
    condition: {
      type: 'threshold',
      operator: '>',
      value: 0
    },
    severity: 'warning',
    notification_channels: []
  });

  useEffect(() => {
    fetchAlerts();
    fetchMetrics();
  }, [filterStatus, filterSeverity]);

  const fetchAlerts = async () => {
    setLoading(true);
    try {
      const response = await listAlerts(
        filterStatus || null,
        filterSeverity || null
      );
      setAlerts(response.data.alerts || []);
    } catch (err) {
      setError('Failed to fetch alerts');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMetrics = async () => {
    try {
      const response = await listMetrics(null, 500);
      setMetrics(response.data.metrics || []);
    } catch (err) {
      console.error('Failed to fetch metrics:', err);
    }
  };

  const handleCreateAlert = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await createAlert(formData);
      resetForm();
      fetchAlerts();
      alert('Alert created successfully!');
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create alert');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateAlert = async (e) => {
    e.preventDefault();
    if (!editingAlert) return;

    setLoading(true);
    setError('');

    try {
      await updateAlert(editingAlert.id, formData);
      resetForm();
      fetchAlerts();
      alert('Alert updated successfully!');
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to update alert');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAlert = async (alertId) => {
    if (!window.confirm('Are you sure you want to delete this alert?')) return;

    setLoading(true);
    try {
      await deleteAlert(alertId);
      fetchAlerts();
      if (selectedAlert?.id === alertId) {
        setSelectedAlert(null);
        setAlertHistory([]);
      }
    } catch (err) {
      setError('Failed to delete alert');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckAlert = async (alertId) => {
    setLoading(true);
    try {
      const response = await checkAlert(alertId);
      alert(`Alert check completed: ${response.data.status}`);
      fetchAlerts();
      if (selectedAlert?.id === alertId) {
        viewAlertDetails(alertId);
      }
    } catch (err) {
      setError('Failed to check alert');
    } finally {
      setLoading(false);
    }
  };

  const viewAlertDetails = async (alertId) => {
    setLoading(true);
    try {
      const [alertResponse, historyResponse] = await Promise.all([
        getAlert(alertId),
        getAlertHistory(alertId, 50)
      ]);
      setSelectedAlert(alertResponse.data.alert);
      setAlertHistory(historyResponse.data.history || []);
    } catch (err) {
      setError('Failed to load alert details');
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (alert) => {
    setEditingAlert(alert);
    setFormData({
      name: alert.name,
      metric: alert.metric,
      condition: alert.condition,
      severity: alert.severity,
      notification_channels: alert.notification_channels || []
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      metric: '',
      condition: {
        type: 'threshold',
        operator: '>',
        value: 0
      },
      severity: 'warning',
      notification_channels: []
    });
    setEditingAlert(null);
    setShowForm(false);
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'triggered': return '🔴';
      case 'resolved': return '🟢';
      default: return '⚪';
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'critical': return '#dc3545';
      case 'warning': return '#ffc107';
      case 'info': return '#17a2b8';
      default: return '#6c757d';
    }
  };

  return (
    <div className="alert-manager">
      <div className="manager-header">
        <div className="header-left">
          <h1>🚨 Alert Manager</h1>
          <p className="subtitle">
            Create and manage alerts for your metrics
          </p>
        </div>
        <button 
          onClick={() => setShowForm(!showForm)} 
          className="btn btn-primary"
        >
          {showForm ? '❌ Cancel' : '➕ Create Alert'}
        </button>
      </div>

      {showForm && (
        <div className="card form-card">
          <h2>{editingAlert ? 'Edit Alert' : 'Create New Alert'}</h2>
          
          <form onSubmit={editingAlert ? handleUpdateAlert : handleCreateAlert}>
            <div className="form-grid">
              <div className="form-group span-2">
                <label>Alert Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  placeholder="High CPU Usage Alert"
                  required
                />
              </div>

              <div className="form-group span-2">
                <label>Metric (PromQL) *</label>
                <div className="metric-input-group">
                  <input
                    type="text"
                    value={formData.metric}
                    onChange={(e) => setFormData({...formData, metric: e.target.value})}
                    placeholder="rate(cpu_usage[5m])"
                    required
                    className="metric-input"
                  />
                  <select
                    onChange={(e) => setFormData({...formData, metric: e.target.value})}
                    className="metric-select"
                  >
                    <option value="">Quick Select...</option>
                    {metrics.map((metric, idx) => (
                      <option key={idx} value={metric}>{metric}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Operator</label>
                <select
                  value={formData.condition.operator}
                  onChange={(e) => setFormData({
                    ...formData,
                    condition: {...formData.condition, operator: e.target.value}
                  })}
                >
                  <option value=">">Greater than (&gt;)</option>
                  <option value="<">Less than (&lt;)</option>
                  <option value=">=">Greater or equal (≥)</option>
                  <option value="<=">Less or equal (≤)</option>
                  <option value="==">Equal (=)</option>
                </select>
              </div>

              <div className="form-group">
                <label>Threshold Value *</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.condition.value}
                  onChange={(e) => setFormData({
                    ...formData,
                    condition: {...formData.condition, value: parseFloat(e.target.value)}
                  })}
                  placeholder="80"
                  required
                />
              </div>

              <div className="form-group">
                <label>Severity</label>
                <select
                  value={formData.severity}
                  onChange={(e) => setFormData({...formData, severity: e.target.value})}
                >
                  <option value="critical">🔴 Critical</option>
                  <option value="warning">🟡 Warning</option>
                  <option value="info">🔵 Info</option>
                </select>
              </div>

              <div className="form-group">
                <label>Notification Channels (comma-separated)</label>
                <input
                  type="text"
                  value={formData.notification_channels.join(', ')}
                  onChange={(e) => setFormData({
                    ...formData,
                    notification_channels: e.target.value.split(',').map(s => s.trim()).filter(s => s)
                  })}
                  placeholder="email, slack, pagerduty"
                />
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? '⏳ Saving...' : editingAlert ? '💾 Update Alert' : '✅ Create Alert'}
              </button>
              <button type="button" onClick={resetForm} className="btn btn-secondary">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {error && (
        <div className="error-box">
          <strong>❌ Error:</strong> {error}
        </div>
      )}

      <div className="content-grid">
        <div className="alerts-list-section">
          <div className="card">
            <div className="card-header">
              <h2>Active Alerts</h2>
              <div className="filters">
                <select 
                  value={filterStatus} 
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="filter-select"
                >
                  <option value="">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="triggered">Triggered</option>
                  <option value="resolved">Resolved</option>
                </select>
                <select 
                  value={filterSeverity} 
                  onChange={(e) => setFilterSeverity(e.target.value)}
                  className="filter-select"
                >
                  <option value="">All Severities</option>
                  <option value="critical">Critical</option>
                  <option value="warning">Warning</option>
                  <option value="info">Info</option>
                </select>
              </div>
            </div>

            {loading && <LoadingSpinner message="Loading alerts..." />}

            {!loading && alerts.length === 0 && (
              <div className="no-data">
                <p>No alerts configured yet</p>
                <small>Click "Create Alert" to get started</small>
              </div>
            )}

            <div className="alerts-list">
              {alerts.map((alert) => (
                <div 
                  key={alert.id} 
                  className={`alert-item ${selectedAlert?.id === alert.id ? 'selected' : ''}`}
                  onClick={() => viewAlertDetails(alert.id)}
                >
                  <div className="alert-item-header">
                    <div className="alert-title">
                      {getStatusIcon(alert.status)} {alert.name}
                    </div>
                    <div className="alert-actions-inline">
                      <button
                        onClick={(e) => { e.stopPropagation(); handleCheckAlert(alert.id); }}
                        className="btn-icon"
                        title="Check Now"
                      >
                        ▶️
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); startEdit(alert); }}
                        className="btn-icon"
                        title="Edit"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleDeleteAlert(alert.id); }}
                        className="btn-icon"
                        title="Delete"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                  
                  <div className="alert-metric">
                    <code>{alert.metric}</code>
                  </div>
                  
                  <div className="alert-condition">
                    {alert.condition.operator} {alert.condition.value}
                  </div>
                  
                  <div className="alert-meta">
                    <span 
                      className="severity-badge" 
                      style={{ background: getSeverityColor(alert.severity) }}
                    >
                      {alert.severity}
                    </span>
                    <span className="trigger-count">
                      Triggers: {alert.trigger_count || 0}
                    </span>
                    {alert.last_checked && (
                      <span className="last-checked">
                        Last checked: {new Date(alert.last_checked).toLocaleTimeString()}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="alert-details-section">
          {selectedAlert ? (
            <div className="card">
              <h2>📋 Alert Details</h2>
              
              <div className="detail-grid">
                <div className="detail-item">
                  <label>Name:</label>
                  <span>{selectedAlert.name}</span>
                </div>
                <div className="detail-item">
                  <label>Status:</label>
                  <span className="status-value">
                    {getStatusIcon(selectedAlert.status)} {selectedAlert.status}
                  </span>
                </div>
                <div className="detail-item span-2">
                  <label>Metric:</label>
                  <code className="detail-code">{selectedAlert.metric}</code>
                </div>
                <div className="detail-item">
                  <label>Condition:</label>
                  <span>
                    {selectedAlert.condition.operator} {selectedAlert.condition.value}
                  </span>
                </div>
                <div className="detail-item">
                  <label>Severity:</label>
                  <span 
                    className="severity-badge" 
                    style={{ background: getSeverityColor(selectedAlert.severity) }}
                  >
                    {selectedAlert.severity}
                  </span>
                </div>
                <div className="detail-item">
                  <label>Trigger Count:</label>
                  <span>{selectedAlert.trigger_count || 0}</span>
                </div>
                <div className="detail-item">
                  <label>Created:</label>
                  <span>{new Date(selectedAlert.created_at).toLocaleString()}</span>
                </div>
              </div>

              <div className="history-section">
                <h3>📜 Alert History</h3>
                {alertHistory.length === 0 ? (
                  <div className="no-data-small">
                    No history available for this alert
                  </div>
                ) : (
                  <div className="history-timeline">
                    {alertHistory.map((record, idx) => (
                      <div key={idx} className="timeline-item">
                        <div className="timeline-marker" style={{
                          background: record.status === 'triggered' ? '#dc3545' : '#28a745'
                        }}></div>
                        <div className="timeline-content">
                          <div className="timeline-header">
                            {getStatusIcon(record.status)} {record.status.toUpperCase()}
                          </div>
                          <div className="timeline-details">
                            <div>Value: <strong>{record.value}</strong></div>
                            <div>Threshold: <strong>{record.threshold}</strong></div>
                            {record.message && <div className="timeline-message">{record.message}</div>}
                          </div>
                          <div className="timeline-timestamp">
                            {new Date(record.timestamp).toLocaleString()}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="card">
              <div className="no-data">
                <p>Select an alert to view details</p>
                <small>Click on any alert from the list</small>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AlertManager;
