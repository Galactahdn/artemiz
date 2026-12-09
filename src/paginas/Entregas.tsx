import { useEffect, useState } from 'react';
import { pedidosService } from '../servicios/pedidos.service';
import { EstadoPedido, UbicacionEntrega, type Pedido } from '../types';

export function Entregas() {
  const [entregas, setEntregas] = useState<Pedido[]>([]);
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function cargar(): Promise<void> {
    setCargando(true);
    setError(null);
    try {
      setEntregas(await pedidosService.listarEntregas());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al listar las entregas');
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    void cargar();
  }, []);

  async function confirmarEntrega(pedido: Pedido): Promise<void> {
    if (
      !window.confirm(
        `¿Confirmar la entrega del pedido #${pedido.id} a ${pedido.cliente?.nombre ?? 'el cliente'}?`,
      )
    ) {
      return;
    }

    setError(null);
    setMensaje(null);

    try {
      await pedidosService.actualizarEstado(pedido.id, EstadoPedido.ENTREGADO);
      setMensaje(`Pedido #${pedido.id} entregado y enviado al historial`);
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al confirmar la entrega');
    }
  }

  const totalEntregas = entregas.reduce((total, pedido) => total + Number(pedido.total), 0);
  const entregasEspeciales = entregas.filter((pedido) => pedido.deliveryEspecial).length;

  return (
    <div className="container mt-4">
      <div className="artemiz-encabezado-pagina d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-3">
        <div>
          <h5 className="artemiz-titulo-seccion m-0">Entregas pendientes</h5>
          <p className="text-muted mb-0 small">
            Solo se muestran pedidos en estado Listo para entrega.
          </p>
        </div>
        <button
          className="button-53"
          style={{ width: 'auto', transform: 'rotate(0deg)', padding: '0.6rem 1.2rem' }}
          onClick={() => void cargar()}
          disabled={cargando}
        >
          {cargando ? 'Actualizando...' : 'Actualizar'}
        </button>
      </div>

      {mensaje && <div className="artemiz-alerta-banner">{mensaje}</div>}
      {error && <div className="artemiz-alerta-banner">{error}</div>}

      <div className="artemiz-kpi-grid">
        <div className="artemiz-kpi">
          <span className="artemiz-kpi-etiqueta">Por entregar</span>
          <span className="artemiz-kpi-valor">{entregas.length}</span>
          <span className="artemiz-kpi-detalle">Pedidos listos para salida</span>
        </div>
        <div className="artemiz-kpi artemiz-kpi--suave">
          <span className="artemiz-kpi-etiqueta">Delivery especial</span>
          <span className="artemiz-kpi-valor">{entregasEspeciales}</span>
          <span className="artemiz-kpi-detalle">Requieren atencion prioritaria</span>
        </div>
        <div className="artemiz-kpi">
          <span className="artemiz-kpi-etiqueta">Valor por entregar</span>
          <span className="artemiz-kpi-valor">Bs. {totalEntregas.toFixed(2)}</span>
          <span className="artemiz-kpi-detalle">Total de los pedidos listos</span>
        </div>
      </div>

      {!cargando && entregas.length === 0 && (
        <div className="artemiz-card text-center">
          <p className="mb-0 text-muted">No hay pedidos listos para entrega en este momento.</p>
        </div>
      )}

      <div className="row g-3">
        {entregas.map((pedido) => (
          <div className="col-12 col-md-6 col-xl-4" key={pedido.id}>
            <div className="artemiz-card h-100 d-flex flex-column">
              <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                <div>
                  <h6 className="artemiz-titulo-seccion mb-1">Pedido #{pedido.id}</h6>
                  <div className="text-muted small">
                    {new Date(pedido.fechaPedido).toLocaleDateString()}
                  </div>
                </div>
                <div className="d-flex flex-column align-items-end gap-1">
                  <span className="artemiz-badge artemiz-badge-listo">Listo para entrega</span>
                  {pedido.deliveryEspecial && (
                    <span className="artemiz-badge artemiz-badge-urgente">Delivery especial</span>
                  )}
                </div>
              </div>

              <div className="mb-2">
                <div className="fw-semibold">{pedido.cliente?.nombre ?? 'Sin cliente'}</div>
                {pedido.cliente?.telefono && (
                  <div className="small">Telefono: {pedido.cliente.telefono}</div>
                )}
                <div className="small">
                  <strong>Ubicacion:</strong> {pedido.ubicacionEntrega ?? 'Sin ubicacion registrada'}
                </div>
                {pedido.ubicacionEntrega === UbicacionEntrega.DELIVERY && (
                  <>
                    {pedido.direccionEntrega && (
                      <div className="small">
                        <strong>Direccion de entrega:</strong> {pedido.direccionEntrega}
                      </div>
                    )}
                    <div className="small">
                      <strong>Comision de delivery:</strong> Bs.{' '}
                      {Number(pedido.comisionEntrega ?? 0).toFixed(2)}
                    </div>
                  </>
                )}
                {pedido.cliente?.direccion && (
                  <div className="small">
                    <strong>Direccion del cliente:</strong> {pedido.cliente.direccion}
                  </div>
                )}
                <div className="small">
                  <strong>Entrega estimada:</strong>{' '}
                  {pedido.fechaEntregaEstimada ?? 'Sin fecha'}
                </div>
              </div>

              <div className="mb-3">
                <div className="fw-semibold small mb-1">Productos</div>
                <ul className="mb-0 ps-3 small">
                  {pedido.detalles.map((detalle) => (
                    <li key={detalle.id}>
                      {detalle.cantidad} x {detalle.producto?.nombre ?? `Producto ${detalle.productoId}`}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-auto">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span className="text-muted small">Total</span>
                  <strong>Bs. {Number(pedido.total).toFixed(2)}</strong>
                </div>
                <button
                  className="button-53 w-100"
                  style={{ transform: 'rotate(0deg)', padding: '0.6rem 1rem', fontSize: '0.95rem' }}
                  onClick={() => void confirmarEntrega(pedido)}
                >
                  Confirmar entrega
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
