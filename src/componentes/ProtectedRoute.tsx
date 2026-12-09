//src/componentes/ProtectedRoute.tsx
import { type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexto/AuthContext';
import { RolUsuario } from '../types.ts';
import { rutaInicioPorRol } from '../utilidades/rutaInicio';

interface ProtectedRouteProps {
  children: ReactNode;
  rolesPermitidos?: RolUsuario[];
}

export function ProtectedRoute({ children, rolesPermitidos }: ProtectedRouteProps) {
  const { usuario, estaAutenticado } = useAuth();

  if (!estaAutenticado || !usuario) {
    return <Navigate to="/login" replace />;
  }

  if (rolesPermitidos && !rolesPermitidos.includes(usuario.rol)) {
    return <Navigate to={rutaInicioPorRol(usuario.rol)} replace />;
  }

  return <>{children}</>;
}
