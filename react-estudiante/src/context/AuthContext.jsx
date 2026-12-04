import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, EVENTO_SESION_EXPIRADA, obtenerToken, TOKEN_KEY } from '../services/api.js';
import { esCorreoUTP } from '../core/validadores.js';

const AuthContext = createContext(null);
const SESSION_KEY = 'foodcampus_usuario';

function leerSesionGuardada() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw && obtenerToken() ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(leerSesionGuardada);

  const login = async (correo, password) => {
    const correoLimpio = correo.trim().toLowerCase();
    if (!esCorreoUTP(correoLimpio)) {
      return { ok: false, error: 'Ingresa un correo institucional válido (@utp.edu.pe).' };
    }

    try {
      const { data: { token, usuario: perfil } } = await api.post('/auth/login', {
        correo: correoLimpio,
        password,
      });
      localStorage.setItem(SESSION_KEY, JSON.stringify(perfil));
      localStorage.setItem(TOKEN_KEY, token);
      setUsuario(perfil);
      return { ok: true, usuario: perfil };
    } catch (error) {
      return {
        ok: false,
        error: error.status === 401 ? 'Correo o contraseña incorrectos.' : error.message,
      };
    }
  };

  const logout = useCallback(() => {
    setUsuario(null);
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignorar error de almacenamiento
    }
  }, []);

  useEffect(() => {
    window.addEventListener(EVENTO_SESION_EXPIRADA, logout);
    return () => window.removeEventListener(EVENTO_SESION_EXPIRADA, logout);
  }, [logout]);

  return (
    <AuthContext.Provider value={{ usuario, estaAutenticado: Boolean(usuario), login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
