import { createContext, type ReactNode, useContext, useState } from 'react';
import { type UsuarioSesion } from '../types.ts';

interface AuthContextValor {
  usuario: UsuarioSesion | null;
  iniciarSesion: (token: string, usuario: UsuarioSesion) => void;
  cerrarSesion: () => void;
  estaAutenticado: boolean;
}

const AuthContext = createContext<AuthContextValor | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(() => {
    try {
      const guardado = localStorage.getItem('usuario_artemiz');
      return guardado ? JSON.parse(guardado) : null;
    } catch {
      return null;
    }
  });

  function iniciarSesion(token: string, nuevoUsuario: UsuarioSesion) {
    localStorage.setItem('token_artemiz', token);
    localStorage.setItem('usuario_artemiz', JSON.stringify(nuevoUsuario));
    setUsuario(nuevoUsuario);
  }

  function cerrarSesion() {
    localStorage.removeItem('token_artemiz');
    localStorage.removeItem('usuario_artemiz');
    setUsuario(null);
  }

  return (
    <AuthContext.Provider
      value={{ usuario, iniciarSesion, cerrarSesion, estaAutenticado: Boolean(usuario) }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValor {
  const contexto = useContext(AuthContext);
  if (!contexto) {
    throw new Error('useAuth debe usarse dentro de un AuthProvider');
  }
  return contexto;
}