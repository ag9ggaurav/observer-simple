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

// MCP Query API
export const queryMetrics = (query) => api.post('/api/v1/mcp/query', { query });
export const createThreshold = (threshold) => api.post('/api/v1/mcp/threshold', threshold);
export const getThresholds = () => api.get('/api/v1/mcp/thresholds');
export const checkThresholds = () => api.get('/api/v1/mcp/check');

export default api;
