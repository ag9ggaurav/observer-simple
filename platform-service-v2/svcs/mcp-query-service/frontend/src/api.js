import axios from 'axios';

export const API_BASE_URL = process.env.REACT_APP_API_URL || '/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests if available
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Handle 401 responses
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      window.location.href = 'http://localhost:3000/login';
    }
    return Promise.reject(error);
  }
);

// Query API
export const executeQuery = (query, timestamp = null) => 
  api.post('/query', { query, timestamp });

export const translateNaturalLanguage = (question, autoExecute = false) => 
  api.post('/query/nl', { question, auto_execute: autoExecute });

export const listMetrics = (pattern = null, limit = 500) => 
  api.get('/metrics', { params: { pattern, limit } });

export const getMetricMetadata = (metricName) => 
  api.get(`/metrics/${metricName}/metadata`);

// Anomaly Detection API
export const detectAnomalies = (metricName, timeRange, algorithm = 'isolation_forest', sensitivity = 0.1) =>
  api.post('/anomaly/detect', { 
    metric_name: metricName, 
    time_range: timeRange, 
    algorithm, 
    sensitivity 
  });

export const getAnomalyHistory = (metricName = null, algorithm = null, limit = 50) =>
  api.get('/anomaly/history', { params: { metric_name: metricName, algorithm, limit } });

// Alert Management API
export const createAlert = (alert) => api.post('/alerts', alert);

export const listAlerts = (status = null, severity = null) =>
  api.get('/alerts', { params: { status, severity } });

export const getAlert = (alertId) => api.get(`/alerts/${alertId}`);

export const updateAlert = (alertId, updates) => api.put(`/alerts/${alertId}`, updates);

export const deleteAlert = (alertId) => api.delete(`/alerts/${alertId}`);

export const checkAlert = (alertId) => api.post(`/alerts/${alertId}/check`);

export const getAlertHistory = (alertId = null, limit = 50) => {
  if (alertId) {
    return api.get(`/alerts/${alertId}/history`, { params: { limit } });
  }
  return api.get('/alerts/history/all', { params: { limit } });
};

// MCP (Model Context Protocol) API
export const getMCPInfo = () => api.get('/mcp/info');

export const listMCPResources = () => 
  api.post('/mcp', {
    jsonrpc: '2.0',
    id: Date.now(),
    method: 'resources/list',
    params: {}
  });

export const readMCPResource = (uri) =>
  api.post('/mcp', {
    jsonrpc: '2.0',
    id: Date.now(),
    method: 'resources/read',
    params: { uri }
  });

export const listMCPTools = () =>
  api.post('/mcp', {
    jsonrpc: '2.0',
    id: Date.now(),
    method: 'tools/list',
    params: {}
  });

export const callMCPTool = (toolName, toolArguments) =>
  api.post('/mcp', {
    jsonrpc: '2.0',
    id: Date.now(),
    method: 'tools/call',
    params: {
      name: toolName,
      arguments: toolArguments
    }
  });

export default api;
