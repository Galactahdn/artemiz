import { useEffect, useState } from 'react';
import { pedidosService } from '../servicios/pedidos.service';
import {
  ModalAsignacionProduccion,
  requiereAsignacionProduccion,
  type DatosAsignacionProduccion,
} from '../componentes/ModalAsignacionProduccion';
import {
  EstadoPedido,
  FLUJO_ESTADOS_PEDIDO,
  type Pedido,
} from '../types';

function siguienteEstado(estado: EstadoPedido): EstadoPedido | null {
  const indice = FLUJO_ESTADOS_PEDIDO.indexOf(estado);
  if (indice === -1 || indice === FLUJO_ESTADOS_PEDIDO.length - 1) {
    return null;
  }
  return FLUJO_ESTADOS_PEDIDO[indice + 1];
}

function etiquetaEstado(estado: EstadoPedido): string {
  if (estado === EstadoPedido.LISTO_PARA_ENTREGA) return 'Listo para entrega';
  return estado;
}

function claseEstado(estado: EstadoPedido): string {
  if (estado === EstadoPedido.PENDIENTE) return 'artemiz-badge-pendiente';
  if (estado === EstadoPedido.LISTO_PARA_ENTREGA) return 'artemiz-badge-listo';
  return 'artemiz-badge-proceso';
}

function fechaOrden(pedido: Pedido): string {
  return pedido.fechaEntregaEstimada ?? '9999-12-31';
}

function formatearFecha(fecha?: string | null): string {
  if (!fecha) return 'Sin fecha estimada';
  return new Date(`${fecha}T00:00:00`).toLocaleDateString();
}

export function GestionProduccion() {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pedidoAsignacion, setPedidoAsignacion] = useState<Pedido | null>(null);
  const [estadoAsignacion, setEstadoAsignacion] = useState<EstadoPedido | null>(null);

  async function cargar(): Promise<void> {
    setCargando(true);
    setError(null);
    try {
      const pedidosData = await pedidosService.listar();
      setPedidos(
        pedidosData
          .filter((pedido) => pedido.estado !== EstadoPedido.ENTREGADO)
          .sort((a, b) => fechaOrden(a).localeCompare(fechaOrden(b))),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar la cola de produccion');
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    void cargar();
  }, []);

  async function avanzar(pedido: Pedido): Promise<void> {
    const siguiente = siguienteEstado(pedido.estado);
    if (!siguiente) return;

    if (siguiente === EstadoPedido.ENTREGADO) {
      setError('La confirmacion de entrega se realiza desde la seccion Entregas');
      return;
    }

    setError(null);
    setMensaje(null);

    if (requiereAsignacionProduccion(siguiente)) {
      setPedidoAsignacion(pedido);
      setEstadoAsignacion(siguiente);
      return;
    }

    if (
      !window.confirm(
        `¿Avanzar el pedido #${pedido.id} de "${etiquetaEstado(pedido.estado)}" a "${etiquetaEstado(siguiente)}"?`,
      )
    ) {
      return;
    }

    try {
      await pedidosService.actualizarEstado(pedido.id, siguiente);
      setMensaje(`Pedido #${pedido.id} actualizado a ${etiquetaEstado(siguiente)}`);
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al avanzar el pedido');
    }
  }

  async function confirmarAsignacion(datos: DatosAsignacionProduccion): Promise<void> {
    if (!pedidoAsignacion || !estadoAsignacion) return;

    await pedidosService.actualizarEstado(pedidoAsignacion.id, estadoAsignacion, datos);
    setMensaje(
      `Pedido #${pedidoAsignacion.id} actualizado a ${etiquetaEstado(estadoAsignacion)} y comision registrada`,
    );
    setPedidoAsignacion(null);
    setEstadoAsignacion(null);
    await cargar();
  }

  const pedidosPendientes = pedidos.filter((pedido) => pedido.estado === EstadoPedido.PENDIENTE);
  const pedidosEnProceso = pedidos.filter(
    (pedido) =>
      pedido.estado === EstadoPedido.DISENO ||
      pedido.estado === EstadoPedido.SUBLIMADO ||
      pedido.estado === EstadoPedido.COSTURA,
  );
  const pedidosListos = pedidos.filter(
    (pedido) => pedido.estado === EstadoPedido.LISTO_PARA_ENTREGA,
  );

  return (
    <div className="container mt-4">
      <div className="artemiz-encabezado-pagina d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-3">
        <div>
          <h5 className="artemiz-titulo-seccion m-0">Cola de Produccion</h5>
          <p className="text-muted mb-0 small">
            Pedidos ordenados por fecha de entrega. Asigna al personal de taller al completar
            sublimado y costura.
          </p>
        </div>
        <button
          className="button-53"
          style={{ width: 'auto', transform: 'rotate(0deg)', padding: '0.6rem 1.2rem' }}
          onClick={() => void cargar()}
          disabled={cargando}
        >
          {cargando ? 'Actualizando...' : 'Actualizar cola'}
        </button>
      </div>

      {mensaje && <div className="artemiz-alerta-banner">{mensaje}</div>}
      {error && <div className="artemiz-alerta-banner">{error}</div>}

      <div className="artemiz-kpi-grid">
        <div className="artemiz-kpi">
          <span className="artemiz-kpi-etiqueta">En cola</span>
          <span className="artemiz-kpi-valor">{pedidos.length}</span>
          <span className="artemiz-kpi-detalle">Pedidos activos en produccion</span>
        </div>
        <div className="artemiz-kpi artemiz-kpi--suave">
          <span className="artemiz-kpi-etiqueta">Pendientes</span>
          <span className="artemiz-kpi-valor">{pedidosPendientes.length}</span>
          <span className="artemiz-kpi-detalle">Aun sin iniciar</span>
        </div>
        <div className="artemiz-kpi">
          <span className="artemiz-kpi-etiqueta">En proceso</span>
          <span className="artemiz-kpi-valor">{pedidosEnProceso.length}</span>
          <span className="artemiz-kpi-detalle">Diseno, sublimado o costura</span>
        </div>
        <div className="artemiz-kpi artemiz-kpi--suave">
          <span className="artemiz-kpi-etiqueta">Listos</span>
          <span className="artemiz-kpi-valor">{pedidosListos.length}</span>
          <span className="artemiz-kpi-detalle">Esperando confirmacion de entrega</span>
        </div>
      </div>

      {!cargando && pedidos.length === 0 && (
        <div className="artemiz-card text-center">
          <p className="mb-0 text-muted">No hay pedidos activos en la cola de produccion.</p>
        </div>
      )}

      <div className="row g-3">
        {pedidos.map((pedido) => {
          const siguiente = siguienteEstado(pedido.estado);
          const pideAsignacion = requiereAsignacionProduccion(siguiente);

          return (
            <div className="col-12 col-xl-6" key={pedido.id}>
              <div className="artemiz-card h-100 d-flex flex-column">
                <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                  <div>
                    <h6 className="artemiz-titulo-seccion mb-1">Pedido #{pedido.id}</h6>
                    <div className="text-muted small">
                      Entrega estimada: {formatearFecha(pedido.fechaEntregaEstimada)}
                    </div>
                  </div>
                  <div className="d-flex flex-column align-items-end gap-1">
                    <span className={`artemiz-badge ${claseEstado(pedido.estado)}`}>
                      {etiquetaEstado(pedido.estado)}
                    </span>
                    {pedido.deliveryEspecial && (
                      <span className="artemiz-badge artemiz-badge-urgente">Delivery especial</span>
                    )}
                  </div>
                </div>

                <div className="mb-2 small">
                  <div className="fw-semibold">{pedido.cliente?.nombre ?? 'Sin cliente'}</div>
                  <div>
                    <strong>Ubicacion:</strong>{' '}
                    {pedido.ubicacionEntrega ?? 'Sin ubicacion registrada'}
                  </div>
                </div>

                <div className="mb-3">
                  <div className="fw-semibold small mb-1">Productos</div>
                  <ul className="mb-0 ps-3 small">
                    {pedido.detalles.map((detalle) => (
                      <li key={detalle.id}>
                        {detalle.cantidad} x{' '}
                        {detalle.producto?.nombre ?? `Producto ${detalle.productoId}`}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-auto">
                  {siguiente && siguiente !== EstadoPedido.ENTREGADO ? (
                    <>
                      {pideAsignacion && (
                        <div className="text-muted small mb-2">
                          Al confirmar se abrira el registro de empleado, tarea y comision.
                        </div>
                      )}
                      <button
                        className="button-53 w-100"
                        style={{
                          transform: 'rotate(0deg)',
                          padding: '0.6rem 1rem',
                          fontSize: '0.95rem',
                        }}
                        onClick={() => void avanzar(pedido)}
                      >
                        Pasar a {etiquetaEstado(siguiente)}
                      </button>
                    </>
                  ) : (
                    <div className="artemiz-alerta-banner mb-0">
                      {pedido.estado === EstadoPedido.LISTO_PARA_ENTREGA
                        ? 'Pedido listo. La confirmacion de entrega se realiza en Entregas.'
                        : 'Pedido en el ultimo estado de produccion.'}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <ModalAsignacionProduccion
        visible={pedidoAsignacion !== null}
        pedido={pedidoAsignacion}
        estadoDestino={estadoAsignacion}
        onCerrar={() => {
          setPedidoAsignacion(null);
          setEstadoAsignacion(null);
        }}
        onConfirmar={confirmarAsignacion}
      />
    </div>
  );
}
