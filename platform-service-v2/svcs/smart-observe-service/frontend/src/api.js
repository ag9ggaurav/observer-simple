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
      const protocol = window.location.protocol;
      const hostname = window.location.hostname;
      window.location.href = `${protocol}//${hostname}:30080/login`;
    }
    return Promise.reject(error);
  }
);

// Metrics API
export const getMetrics = () => api.get('/metrics');
export const createMetric = (metric) => api.post('/metrics', metric);
export const updateMetric = (id, metric) => api.put(`/metrics/${id}`, metric);
export const deleteMetric = (id) => api.delete(`/metrics/${id}`);
export const approveMetric = (id) => api.post(`/metrics/${id}/approve`);
export const calculateCost = (id) => api.post(`/metrics/${id}/calculate-cost`);

// Sync API
export const triggerSync = () => api.post('/sync');

// Teams API
export const getTeams = () => api.get('/teams');
export const createTeam = (team) => api.post('/teams', team);

// Services API
export const getServices = () => api.get('/services');
export const createService = (service) => api.post('/services', service);

// Projects API
export const getProjects = () => api.get('/projects');
export const createProject = (project) => api.post('/projects', project);
export const getProject = (id) => api.get(`/projects/${id}`);
export const deleteProject = (id) => api.delete(`/projects/${id}`);
export const regenerateToken = (id) => api.post(`/projects/${id}/regenerate-token`);
export const suspendProject = (id) => api.post(`/projects/${id}/suspend`);
export const activateProject = (id) => api.post(`/projects/${id}/activate`);
export const syncAllTokens = () => api.post('/projects/sync-tokens');

export default api;
