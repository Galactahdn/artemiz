//src/App.tsx
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexto/AuthContext';
import { ProtectedRoute } from './componentes/ProtectedRoute';
import Navbar from './componentes/Navbar';
import Login from './paginas/Login';
import { GestionProductos } from './paginas/GestionProductos';
import { GestionPedidos } from './paginas/GestionPedidos';
import { GestionProduccion } from './paginas/GestionProduccion';
import { GestionPersonalComisiones } from './paginas/GestionPersonalComisiones';
import { Entregas } from './paginas/Entregas';
import { HistorialPedidos } from './paginas/HistorialPedidos';
import { Alertas } from './paginas/Alertas';
import { RolUsuario } from './types.ts';
import { rutaInicioPorRol } from './utilidades/rutaInicio';

function LayoutPrincipal({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      {children}
    </>
  );
}

function RutaInicio() {
  const { usuario } = useAuth();

  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={rutaInicioPorRol(usuario.rol)} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route
            path="/pedidos"
            element={
              <ProtectedRoute rolesPermitidos={[RolUsuario.ADMINISTRADOR, RolUsuario.VENTAS_DELIVERY]}>
                <LayoutPrincipal>
                  <GestionPedidos />
                </LayoutPrincipal>
              </ProtectedRoute>
            }
          />

          <Route
            path="/entregas"
            element={
              <ProtectedRoute rolesPermitidos={[RolUsuario.ADMINISTRADOR, RolUsuario.VENTAS_DELIVERY]}>
                <LayoutPrincipal>
                  <Entregas />
                </LayoutPrincipal>
              </ProtectedRoute>
            }
          />

          <Route
            path="/historial"
            element={
              <ProtectedRoute rolesPermitidos={[RolUsuario.ADMINISTRADOR, RolUsuario.VENTAS_DELIVERY]}>
                <LayoutPrincipal>
                  <HistorialPedidos />
                </LayoutPrincipal>
              </ProtectedRoute>
            }
          />

          <Route
            path="/productos"
            element={
              <ProtectedRoute rolesPermitidos={[RolUsuario.ADMINISTRADOR, RolUsuario.LOGISTICA]}>
                <LayoutPrincipal>
                  <GestionProductos />
                </LayoutPrincipal>
              </ProtectedRoute>
            }
          />

          <Route
            path="/alertas"
            element={
              <ProtectedRoute rolesPermitidos={[RolUsuario.ADMINISTRADOR, RolUsuario.LOGISTICA]}>
                <LayoutPrincipal>
                  <Alertas />
                </LayoutPrincipal>
              </ProtectedRoute>
            }
          />

          <Route
            path="/produccion"
            element={
              <ProtectedRoute rolesPermitidos={[RolUsuario.ADMINISTRADOR, RolUsuario.LOGISTICA]}>
                <LayoutPrincipal>
                  <GestionProduccion />
                </LayoutPrincipal>
              </ProtectedRoute>
            }
          />

          <Route
            path="/personal"
            element={
              <ProtectedRoute rolesPermitidos={[RolUsuario.ADMINISTRADOR, RolUsuario.LOGISTICA]}>
                <LayoutPrincipal>
                  <GestionPersonalComisiones />
                </LayoutPrincipal>
              </ProtectedRoute>
            }
          />

          <Route path="/inventario" element={<Navigate to="/productos" replace />} />
          <Route path="/" element={<RutaInicio />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
