import axios from 'axios';

const resolveApiBaseUrl = () => {
  const configured = (import.meta.env.VITE_API_BASE_URL || '').trim();
  const raw = configured || (import.meta.env.DEV ? 'http://localhost:8000' : '');

  if (!raw) {
    console.error('VITE_API_BASE_URL is not configured for production build.');
    return '/api/v1';
  }

  let normalized = raw.replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(normalized)) {
    const isLocalHost =
      normalized.startsWith('localhost') || normalized.startsWith('127.0.0.1');
    normalized = `${isLocalHost ? 'http' : 'https'}://${normalized}`;
  }

  return normalized.endsWith('/api/v1') ? normalized : `${normalized}/api/v1`;
};

const api = axios.create({
  baseURL: resolveApiBaseUrl(),
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const reqUrl = error.config?.url || '';
    if (error.response?.status === 401 && !reqUrl.includes('/auth/login')) {
      localStorage.removeItem('token');
    }
    return Promise.reject(error);
  }
);

export default api;
