import { useEffect, useState } from 'react';
import { Tabla, type ColumnaTabla } from '../componentes/Tabla';
import { alertasService } from '../servicios/alertas.service';
import { type AlertaStock } from '../types';

function etiquetaTipo(tipo: AlertaStock['tipo']): string {
  if (tipo === 'producto') return 'Stock de producto';
  if (tipo === 'material') return 'Material';
  return 'Pedido';
}

function claseTipo(tipo: AlertaStock['tipo']): string {
  if (tipo === 'pedido') return 'artemiz-badge-pendiente';
  return 'artemiz-badge-proceso';
}

export function Alertas() {
  const [alertas, setAlertas] = useState<AlertaStock[]>([]);
  const [soloNoLeidas, setSoloNoLeidas] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function cargar(soloNoLeidasActual = soloNoLeidas): Promise<void> {
    setCargando(true);
    setError(null);
    try {
      setAlertas(await alertasService.listar(soloNoLeidasActual));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al listar las alertas');
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    void cargar(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function marcarLeida(alerta: AlertaStock): Promise<void> {
    setError(null);
    setMensaje(null);
    try {
      await alertasService.marcarLeida(alerta.id);
      setMensaje('Alerta marcada como leida');
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al marcar la alerta');
    }
  }

  async function marcarAtendida(alerta: AlertaStock): Promise<void> {
    setError(null);
    setMensaje(null);
    try {
      await alertasService.marcarAtendida(alerta.id);
      setMensaje('Alerta marcada como atendida');
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al atender la alerta');
    }
  }

  const columnas: ColumnaTabla<AlertaStock>[] = [
    {
      encabezado: 'Tipo',
      render: (alerta) => (
        <span className={`artemiz-badge ${claseTipo(alerta.tipo)}`}>{etiquetaTipo(alerta.tipo)}</span>
      ),
    },
    { encabezado: 'Mensaje', render: (alerta) => alerta.mensaje },
    {
      encabezado: 'Fecha',
      render: (alerta) => new Date(alerta.creadoEn).toLocaleString(),
    },
    {
      encabezado: 'Estado',
      render: (alerta) => (
        <span
          className={`artemiz-badge ${
            alerta.atendida
              ? 'artemiz-badge-entregado'
              : alerta.leida
                ? 'artemiz-badge-proceso'
                : 'artemiz-badge-urgente'
          }`}
        >
          {alerta.atendida ? 'Atendida' : alerta.leida ? 'Leida' : 'Nueva'}
        </span>
      ),
    },
    {
      encabezado: 'Acciones',
      render: (alerta) => (
        <div className="d-flex flex-wrap gap-2">
          {!alerta.leida && (
            <button
              className="btn btn-sm btn-outline-secondary"
              onClick={() => void marcarLeida(alerta)}
            >
              Marcar leida
            </button>
          )}
          {!alerta.atendida && (
            <button
              className="btn btn-sm btn-outline-secondary"
              onClick={() => void marcarAtendida(alerta)}
            >
              Atender
            </button>
          )}
        </div>
      ),
    },
  ];

  const alertasNoLeidas = alertas.filter((alerta) => !alerta.leida).length;
  const alertasAtendidas = alertas.filter((alerta) => alerta.atendida).length;

  return (
    <div className="container mt-4">
      <div className="artemiz-encabezado-pagina d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-3">
        <div>
          <h5 className="artemiz-titulo-seccion m-0">Alertas internas</h5>
          <p className="text-muted mb-0 small">
            Avisos de pedidos nuevos, delivery especial y stock bajo.
          </p>
        </div>
        <div className="d-flex align-items-center gap-2">
          <div className="form-check mb-0">
            <input
              className="form-check-input"
              type="checkbox"
              id="soloNoLeidas"
              checked={soloNoLeidas}
              onChange={(evento) => {
                const valor = evento.target.checked;
                setSoloNoLeidas(valor);
                void cargar(valor);
              }}
            />
            <label className="form-check-label" htmlFor="soloNoLeidas">
              Solo no leidas
            </label>
          </div>
          <button className="btn btn-outline-secondary" onClick={() => void cargar()} disabled={cargando}>
            {cargando ? 'Actualizando...' : 'Actualizar'}
          </button>
        </div>
      </div>

      {mensaje && <div className="artemiz-alerta-banner">{mensaje}</div>}
      {error && <div className="artemiz-alerta-banner">{error}</div>}

      <div className="artemiz-kpi-grid">
        <div className="artemiz-kpi">
          <span className="artemiz-kpi-etiqueta">Alertas</span>
          <span className="artemiz-kpi-valor">{alertas.length}</span>
          <span className="artemiz-kpi-detalle">En la bandeja actual</span>
        </div>
        <div className="artemiz-kpi artemiz-kpi--suave">
          <span className="artemiz-kpi-etiqueta">No leidas</span>
          <span className="artemiz-kpi-valor">{alertasNoLeidas}</span>
          <span className="artemiz-kpi-detalle">Requieren revision</span>
        </div>
        <div className="artemiz-kpi">
          <span className="artemiz-kpi-etiqueta">Atendidas</span>
          <span className="artemiz-kpi-valor">{alertasAtendidas}</span>
          <span className="artemiz-kpi-detalle">Ya resueltas</span>
        </div>
      </div>

      <div className="artemiz-card">
        <Tabla
          columnas={columnas}
          datos={alertas}
          obtenerLlave={(alerta) => alerta.id}
          mensajeVacio="No hay alertas para mostrar"
        />
      </div>
    </div>
  );
}
