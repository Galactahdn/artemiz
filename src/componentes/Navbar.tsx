// src/componentes/Navbar.tsx
import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexto/AuthContext';
import { RolUsuario } from '../types';
import { alertasService } from '../servicios/alertas.service';
import { authService } from '../servicios/auth.service';

interface EnlaceNav {
  ruta: string;
  etiqueta: string;
  rolesPermitidos: RolUsuario[];
}

const ENLACES_NAV: EnlaceNav[] = [
  { ruta: '/pedidos', etiqueta: 'Pedidos', rolesPermitidos: [RolUsuario.VENTAS_DELIVERY, RolUsuario.ADMINISTRADOR] },
  { ruta: '/entregas', etiqueta: 'Entregas', rolesPermitidos: [RolUsuario.VENTAS_DELIVERY, RolUsuario.ADMINISTRADOR] },
  { ruta: '/historial', etiqueta: 'Historial', rolesPermitidos: [RolUsuario.VENTAS_DELIVERY, RolUsuario.ADMINISTRADOR] },
  { ruta: '/produccion', etiqueta: 'Produccion', rolesPermitidos: [RolUsuario.LOGISTICA, RolUsuario.ADMINISTRADOR] },
  { ruta: '/productos', etiqueta: 'Productos', rolesPermitidos: [RolUsuario.LOGISTICA, RolUsuario.ADMINISTRADOR] },
  { ruta: '/alertas', etiqueta: 'Alertas', rolesPermitidos: [RolUsuario.LOGISTICA, RolUsuario.ADMINISTRADOR] },
  { ruta: '/personal', etiqueta: 'Personal', rolesPermitidos: [RolUsuario.LOGISTICA, RolUsuario.ADMINISTRADOR] },
];

const Navbar = () => {
  const { usuario, cerrarSesion } = useAuth();
  const location = useLocation();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [alertasNoLeidas, setAlertasNoLeidas] = useState(0);

  useEffect(() => {
    if (!usuario || usuario.rol === RolUsuario.VENTAS_DELIVERY) {
      return;
    }

    void alertasService
      .contarNoLeidas()
      .then(setAlertasNoLeidas)
      .catch(() => setAlertasNoLeidas(0));
  }, [usuario]);

  if (!usuario) return null;

  const enlacesVisibles = ENLACES_NAV.filter((enlace) =>
    enlace.rolesPermitidos.includes(usuario.rol)
  );

  async function manejarCierreSesion(): Promise<void> {
    await authService.registrarSalida();
    localStorage.clear();
    sessionStorage.clear();
    cerrarSesion();
    window.location.href = '/login';
  }

  return (
    <nav
      className="navbar navbar-expand-lg artemiz-navbar shadow-sm px-3 position-relative"
      style={{ zIndex: 1030 }}
    >
      <div className="container-fluid">
        <Link
          className="navbar-brand d-flex align-items-center"
          to="/"
          onClick={() => setMenuAbierto(false)}
          style={{ color: '#dfd9d8' }}
        >
          <img src="/logo.jpg" alt="Logo de Artemiz" className="artemiz-logo" />
          <span className="fw-bold tracking-wide" style={{ fontSize: '1.4rem', letterSpacing: '2px' }}>
            ARTEMIZ
          </span>
        </Link>

        <button
          className="navbar-toggler border-0"
          type="button"
          aria-expanded={menuAbierto}
          aria-label="Abrir menu"
          onClick={() => setMenuAbierto(!menuAbierto)}
          style={{ filter: 'invert(1)' }}
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div
          className={`collapse navbar-collapse artemiz-navbar-collapse ${menuAbierto ? 'show' : ''}`}
          id="navbarNav"
        >
          <ul className="navbar-nav mx-auto gap-1">
            {enlacesVisibles.map((enlace) => {
              const activo = location.pathname === enlace.ruta;
              return (
                <li className="nav-item" key={enlace.ruta}>
                  <Link
                    className={`nav-link fw-semibold rounded px-3 ${activo ? 'active-link' : ''}`}
                    to={enlace.ruta}
                    onClick={() => setMenuAbierto(false)}
                    style={{
                      color: activo ? '#ffffff' : '#dfd9d8',
                      backgroundColor: activo ? 'var(--artemiz-rosa-medio)' : 'transparent',
                      transition: 'background-color 0.2s ease',
                    }}
                  >
                    {enlace.etiqueta}
                    {enlace.etiqueta === 'Alertas' && alertasNoLeidas > 0 && (
                      <span
                        className="badge ms-1"
                        style={{ backgroundColor: 'var(--artemiz-rosa-oscuro)', color: '#ffffff' }}
                      >
                        {alertasNoLeidas}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="d-flex flex-column flex-lg-row align-items-center gap-3 mt-3 mt-lg-0 pb-2 pb-lg-0">
            <span className="fw-semibold text-center text-lg-end" style={{ color: '#dfd9d8', fontSize: '0.9rem' }}>
              {usuario.nombre} <br className="d-lg-none" />
              <span style={{ fontSize: '0.75rem', opacity: 0.8 }}>({usuario.rol})</span>
            </span>
            <button
              className="button-53"
              type="button"
              style={{ maxWidth: '150px', fontSize: '0.9rem', padding: '0.5rem 1rem', transform: 'rotate(0deg)' }}
              onClick={() => void manejarCierreSesion()}
            >
              Cerrar sesion
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
