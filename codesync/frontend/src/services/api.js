import axios from 'axios';

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

const api = axios.create({
  baseURL: BASE,
  timeout: 10_000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.response.use(
  (r) => r.data,
  (err) => {
    const msg = err.response?.data?.error || err.message || 'Request failed';
    return Promise.reject(new Error(msg));
  }
);

export const createRoom = (username, language = 'javascript') =>
  api.post('/rooms', { username, language });

export const getRoom = (roomId) => api.get(`/rooms/${roomId}`);

export const getRoomHistory = (roomId) => api.get(`/rooms/${roomId}/history`);

export const executeCode = (code, language) =>
  api.post('/execute', { code, language });

export const healthCheck = () => api.get('/health');
