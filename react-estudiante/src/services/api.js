import axios from 'axios';

export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

export const TOKEN_KEY = 'foodcampus_token';
export const EVENTO_SESION_EXPIRADA = 'foodcampus:sesion-expirada';

export function obtenerToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function notificarSesionExpirada() {
  if (!obtenerToken()) return;
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignorar error de almacenamiento
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(EVENTO_SESION_EXPIRADA));
  }
}

export class ErrorHttp extends Error {
  constructor(status) {
    const mensajes = {
      400: 'La API no pudo procesar los datos enviados.',
      401: 'Vuelve a iniciar sesión.',
      403: 'No tienes permiso para realizar esta acción.',
      404: 'El recurso solicitado ya no está disponible.',
      409: 'Hay un conflicto con los datos actuales. Actualiza e inténtalo de nuevo.',
    };
    super(mensajes[status] ?? `La API respondió con un error (${status}).`);
    this.status = status;
  }
}

export async function leerRespuesta(response) {
  if (!response.ok) {
    if (response.status === 401) notificarSesionExpirada();
    throw new ErrorHttp(response.status);
  }
  return response.json();
}

export async function consultar(ruta, signal) {
  const token = obtenerToken();
  const response = await fetch(`${API_URL}${ruta}`, {
    signal,
    cache: 'no-store',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  return leerRespuesta(response);
}

export const api = axios.create({ baseURL: API_URL, timeout: 10000 });
api.interceptors.request.use((config) => {
  const token = obtenerToken();
  if (token && config.url !== '/auth/login') {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && error.config?.url !== '/auth/login') {
      notificarSesionExpirada();
    }
    return Promise.reject(error.response
      ? new ErrorHttp(error.response.status)
      : new Error('No se pudo conectar con el API de FoodCampus.'));
  }
);
