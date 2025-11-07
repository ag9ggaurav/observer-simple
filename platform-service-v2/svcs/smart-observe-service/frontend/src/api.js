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

// Metrics API
export const getMetrics = () => api.get('/api/v1/metrics');
export const createMetric = (metric) => api.post('/api/v1/metrics', metric);
export const updateMetric = (id, metric) => api.put(`/api/v1/metrics/${id}`, metric);
export const deleteMetric = (id) => api.delete(`/api/v1/metrics/${id}`);
export const approveMetric = (id) => api.post(`/api/v1/metrics/${id}/approve`);
export const calculateCost = (id) => api.post(`/api/v1/metrics/${id}/calculate-cost`);

// Sync API
export const triggerSync = () => api.post('/api/v1/sync');

// Teams API
export const getTeams = () => api.get('/api/v1/teams');
export const createTeam = (team) => api.post('/api/v1/teams', team);

// Services API
export const getServices = () => api.get('/api/v1/services');
export const createService = (service) => api.post('/api/v1/services', service);

// Projects API
export const getProjects = () => api.get('/api/v1/projects');
export const createProject = (project) => api.post('/api/v1/projects', project);
export const getProject = (id) => api.get(`/api/v1/projects/${id}`);
export const deleteProject = (id) => api.delete(`/api/v1/projects/${id}`);
export const regenerateToken = (id) => api.post(`/api/v1/projects/${id}/regenerate-token`);
export const suspendProject = (id) => api.post(`/api/v1/projects/${id}/suspend`);
export const activateProject = (id) => api.post(`/api/v1/projects/${id}/activate`);
export const syncAllTokens = () => api.post('/api/v1/projects/sync-tokens');

export default api;
