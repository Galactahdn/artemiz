import axios from 'axios';

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:3000/api'
).replace(/\/+$/, '');

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token_artemiz');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (respuesta) => respuesta,
  (error) => {
    if (error.response?.status === 401 && !window.location.pathname.startsWith('/login')) {
      localStorage.removeItem('token_artemiz');
      localStorage.removeItem('usuario_artemiz');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  },
);

export function obtenerMensajeError(error: unknown, mensajePorDefecto: string): string {
  if (axios.isAxiosError(error)) {
    const datos = error.response?.data as { message?: string | string[] } | undefined;
    if (Array.isArray(datos?.message)) {
      return datos.message[0];
    }
    if (typeof datos?.message === 'string') {
      return datos.message;
    }
    if (error.message) {
      return error.message;
    }
  }
  return mensajePorDefecto;
}
