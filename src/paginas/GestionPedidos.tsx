import { type FormEvent, useEffect, useState } from 'react';
import { Tabla, type ColumnaTabla } from '../componentes/Tabla';
import { Modal } from '../componentes/Modal';
import {
  ModalAsignacionProduccion,
  requiereAsignacionProduccion,
  type DatosAsignacionProduccion,
} from '../componentes/ModalAsignacionProduccion';
import { pedidosService } from '../servicios/pedidos.service';
import { clientesService } from '../servicios/clientes.service';
import { productosService } from '../servicios/productos.service';
import {
  EstadoPedido,
  FLUJO_ESTADOS_PEDIDO,
  UbicacionEntrega,
  type Cliente,
  type Pedido,
  type Producto,
} from '../types';

const OPCIONES_UBICACION = Object.values(UbicacionEntrega);
const ESTADOS_FILTRO = FLUJO_ESTADOS_PEDIDO.filter(
  (estado) => estado !== EstadoPedido.ENTREGADO,
);

interface ItemFormulario {
  productoId: number | '';
  cantidad: number;
}

function siguienteEstado(estado: EstadoPedido): EstadoPedido | null {
  const indice = FLUJO_ESTADOS_PEDIDO.indexOf(estado);
  if (indice === -1 || indice === FLUJO_ESTADOS_PEDIDO.length - 1) {
    return null;
  }
  return FLUJO_ESTADOS_PEDIDO[indice + 1];
}

function etiquetaEstado(estado: EstadoPedido): string {
  return estado === EstadoPedido.LISTO_PARA_ENTREGA ? 'Listo para entrega' : estado;
}

function claseEstado(estado: EstadoPedido): string {
  if (estado === EstadoPedido.PENDIENTE) return 'artemiz-badge-pendiente';
  if (estado === EstadoPedido.LISTO_PARA_ENTREGA) return 'artemiz-badge-listo';
  if (estado === EstadoPedido.ENTREGADO) return 'artemiz-badge-entregado';
  return 'artemiz-badge-proceso';
}

export function GestionPedidos() {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [filtroEstado, setFiltroEstado] = useState<'' | EstadoPedido>('');
  const [filtroBuscar, setFiltroBuscar] = useState('');
  const [filtroDesde, setFiltroDesde] = useState('');
  const [filtroHasta, setFiltroHasta] = useState('');

  const [modalAbierto, setModalAbierto] = useState(false);
  const [pedidoAsignacion, setPedidoAsignacion] = useState<Pedido | null>(null);
  const [estadoAsignacion, setEstadoAsignacion] = useState<EstadoPedido | null>(null);
  const [modoCliente, setModoCliente] = useState<'existente' | 'nuevo'>('existente');
  const [clienteId, setClienteId] = useState<number | ''>('');
  const [clienteNombre, setClienteNombre] = useState('');
  const [clienteTelefono, setClienteTelefono] = useState('');
  const [fechaEntregaEstimada, setFechaEntregaEstimada] = useState('');
  const [ubicacionEntrega, setUbicacionEntrega] = useState('');
  const [direccionEntrega, setDireccionEntrega] = useState('');
  const [comisionEntrega, setComisionEntrega] = useState(0);
  const [deliveryEspecial, setDeliveryEspecial] = useState(false);
  const [items, setItems] = useState<ItemFormulario[]>([{ productoId: '', cantidad: 1 }]);

  async function cargarCatalogos(): Promise<void> {
    const [clientesData, productosData] = await Promise.all([
      clientesService.listar(),
      productosService.listar(),
    ]);
    setClientes(clientesData);
    setProductos(productosData);
  }

  async function cargarPedidos(): Promise<void> {
    setCargando(true);
    setError(null);
    try {
      setPedidos(
        await pedidosService.listar({
          estado: filtroEstado || undefined,
          desde: filtroDesde || undefined,
          hasta: filtroHasta || undefined,
          buscar: filtroBuscar.trim() || undefined,
        }),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al listar pedidos');
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    void cargarPedidos();
    void cargarCatalogos().catch((err) => {
      setError(err instanceof Error ? err.message : 'Error al cargar clientes y productos');
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function limpiarFiltros(): void {
    setFiltroEstado('');
    setFiltroBuscar('');
    setFiltroDesde('');
    setFiltroHasta('');
    setTimeout(() => {
      void pedidosService
        .listar()
        .then(setPedidos)
        .catch((err) => setError(err instanceof Error ? err.message : 'Error al listar pedidos'));
    }, 0);
  }

  function limpiarFormulario(): void {
    setModoCliente('existente');
    setClienteId('');
    setClienteNombre('');
    setClienteTelefono('');
    setFechaEntregaEstimada('');
    setUbicacionEntrega('');
    setDireccionEntrega('');
    setComisionEntrega(0);
    setDeliveryEspecial(false);
    setItems([{ productoId: '', cantidad: 1 }]);
  }

  function actualizarItem(indice: number, cambios: Partial<ItemFormulario>): void {
    setItems((actuales) =>
      actuales.map((item, posicion) => (posicion === indice ? { ...item, ...cambios } : item)),
    );
  }

  function agregarItem(): void {
    setItems((actuales) => [...actuales, { productoId: '', cantidad: 1 }]);
  }

  function quitarItem(indice: number): void {
    setItems((actuales) => actuales.filter((_item, posicion) => posicion !== indice));
  }

  const totalEstimado = items.reduce((total, item) => {
    const producto = productos.find((productoActual) => productoActual.id === Number(item.productoId));
    if (!producto) return total;
    return total + Number(producto.precioVenta) * Number(item.cantidad);
  }, 0);

  async function crearPedido(evento: FormEvent): Promise<void> {
    evento.preventDefault();
    setError(null);
    setMensaje(null);

    if (modoCliente === 'existente' && !clienteId) {
      setError('Selecciona un cliente existente');
      return;
    }

    if (modoCliente === 'nuevo' && !clienteNombre.trim()) {
      setError('Escribe el nombre del cliente nuevo');
      return;
    }

    const itemsValidos = items
      .filter((item) => item.productoId !== '' && Number(item.cantidad) > 0)
      .map((item) => ({ productoId: Number(item.productoId), cantidad: Number(item.cantidad) }));

    if (itemsValidos.length === 0) {
      setError('Agrega al menos un producto al pedido');
      return;
    }

    const esDelivery = ubicacionEntrega === UbicacionEntrega.DELIVERY;

    if (esDelivery && !direccionEntrega.trim()) {
      setError('Escribe la direccion exacta para la entrega por Delivery');
      return;
    }

    try {
      await pedidosService.crear({
        ...(modoCliente === 'existente'
          ? { clienteId: Number(clienteId) }
          : {
              clienteNuevo: {
                nombre: clienteNombre.trim(),
                telefono: clienteTelefono.trim() || undefined,
              },
            }),
        fechaEntregaEstimada: fechaEntregaEstimada || undefined,
        ubicacionEntrega: ubicacionEntrega || undefined,
        direccionEntrega: esDelivery ? direccionEntrega.trim() || undefined : undefined,
        comisionEntrega: esDelivery ? Number(comisionEntrega) : undefined,
        deliveryEspecial,
        items: itemsValidos,
      });

      setModalAbierto(false);
      limpiarFormulario();
      setMensaje('Pedido registrado en estado Pendiente. El inventario no se descuenta al agendar.');
      await Promise.all([cargarPedidos(), cargarCatalogos()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear el pedido');
    }
  }

  async function avanzarEstado(pedido: Pedido): Promise<void> {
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
        `¿Cambiar el pedido #${pedido.id} de "${etiquetaEstado(pedido.estado)}" a "${etiquetaEstado(siguiente)}"?`,
      )
    ) {
      return;
    }

    try {
      await pedidosService.actualizarEstado(pedido.id, siguiente);
      setMensaje(`Pedido #${pedido.id} actualizado a ${etiquetaEstado(siguiente)}`);
      await cargarPedidos();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cambiar el estado');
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
    await cargarPedidos();
  }

  async function eliminarPedido(pedido: Pedido): Promise<void> {
    if (!window.confirm(`¿Eliminar el pedido #${pedido.id}?`)) return;
    setError(null);
    setMensaje(null);

    try {
      await pedidosService.eliminar(pedido.id);
      setMensaje(`Pedido #${pedido.id} eliminado`);
      await cargarPedidos();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar el pedido');
    }
  }

  const columnas: ColumnaTabla<Pedido>[] = [
    { encabezado: 'Pedido', render: (pedido) => `#${pedido.id}` },
    {
      encabezado: 'Cliente',
      render: (pedido) => (
        <div>
          <strong>{pedido.cliente?.nombre ?? 'Sin cliente'}</strong>
          {pedido.cliente?.telefono && (
            <div className="text-muted small">{pedido.cliente.telefono}</div>
          )}
        </div>
      ),
    },
    {
      encabezado: 'Fecha pedido',
      render: (pedido) => new Date(pedido.fechaPedido).toLocaleDateString(),
    },
    {
      encabezado: 'Entrega estimada',
      render: (pedido) => pedido.fechaEntregaEstimada ?? 'Sin fecha',
    },
    {
      encabezado: 'Ubicacion',
      render: (pedido) => pedido.ubicacionEntrega ?? 'Sin ubicacion',
    },
    {
      encabezado: 'Delivery',
      render: (pedido) =>
        pedido.deliveryEspecial ? (
          <span className="artemiz-badge artemiz-badge-urgente">Especial</span>
        ) : (
          'Normal'
        ),
    },
    {
      encabezado: 'Total',
      render: (pedido) => `Bs. ${Number(pedido.total).toFixed(2)}`,
    },
    {
      encabezado: 'Estado',
      render: (pedido) => (
        <span className={`artemiz-badge ${claseEstado(pedido.estado)}`}>
          {etiquetaEstado(pedido.estado)}
        </span>
      ),
    },
    {
      encabezado: 'Acciones',
      render: (pedido) => {
        const siguiente = siguienteEstado(pedido.estado);
        const puedeEliminar =
          pedido.estado === EstadoPedido.PENDIENTE || pedido.estado === EstadoPedido.DISENO;

        return (
          <div className="d-flex flex-wrap gap-2">
            {siguiente && siguiente !== EstadoPedido.ENTREGADO && (
              <button
                className="btn btn-sm btn-outline-secondary"
                onClick={() => void avanzarEstado(pedido)}
              >
                Pasar a {etiquetaEstado(siguiente)}
              </button>
            )}
            {siguiente === EstadoPedido.ENTREGADO && (
              <span className="text-muted small align-self-center">
                Confirmar entrega en Entregas
              </span>
            )}
            {puedeEliminar && (
              <button
                className="btn btn-sm btn-outline-danger"
                onClick={() => void eliminarPedido(pedido)}
              >
                Eliminar
              </button>
            )}
          </div>
        );
      },
    },
  ];

  const resumenPedidos = {
    total: pedidos.length,
    pendientes: pedidos.filter((pedido) => pedido.estado === EstadoPedido.PENDIENTE).length,
    enProceso: pedidos.filter(
      (pedido) =>
        pedido.estado === EstadoPedido.DISENO ||
        pedido.estado === EstadoPedido.COSTURA ||
        pedido.estado === EstadoPedido.SUBLIMADO,
    ).length,
    listos: pedidos.filter((pedido) => pedido.estado === EstadoPedido.LISTO_PARA_ENTREGA).length,
  };

  return (
    <div className="container mt-4">
      <div className="artemiz-encabezado-pagina d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-3">
        <div>
          <h5 className="artemiz-titulo-seccion m-0">Gestion de Pedidos</h5>
          <p className="text-muted mb-0 small">
            Agenda pedidos, registra clientes nuevos y avanza el flujo de produccion.
          </p>
        </div>
        <button
          className="button-53"
          style={{ width: 'auto', transform: 'rotate(0deg)', padding: '0.6rem 1.2rem' }}
          onClick={() => setModalAbierto(true)}
        >
          Nuevo pedido
        </button>
      </div>

      {mensaje && <div className="artemiz-alerta-banner">{mensaje}</div>}
      {error && <div className="artemiz-alerta-banner">{error}</div>}

      <div className="artemiz-kpi-grid">
        <div className="artemiz-kpi">
          <span className="artemiz-kpi-etiqueta">Pedidos</span>
          <span className="artemiz-kpi-valor">{resumenPedidos.total}</span>
          <span className="artemiz-kpi-detalle">Segun los filtros actuales</span>
        </div>
        <div className="artemiz-kpi artemiz-kpi--suave">
          <span className="artemiz-kpi-etiqueta">Pendientes</span>
          <span className="artemiz-kpi-valor">{resumenPedidos.pendientes}</span>
          <span className="artemiz-kpi-detalle">Por iniciar produccion</span>
        </div>
        <div className="artemiz-kpi">
          <span className="artemiz-kpi-etiqueta">En produccion</span>
          <span className="artemiz-kpi-valor">{resumenPedidos.enProceso}</span>
          <span className="artemiz-kpi-detalle">Diseno, costura o sublimado</span>
        </div>
        <div className="artemiz-kpi artemiz-kpi--suave">
          <span className="artemiz-kpi-etiqueta">Listos</span>
          <span className="artemiz-kpi-valor">{resumenPedidos.listos}</span>
          <span className="artemiz-kpi-detalle">Para confirmar entrega</span>
        </div>
      </div>

      <div className="artemiz-card">
        <form
          className="row g-2 align-items-end"
          onSubmit={(evento) => {
            evento.preventDefault();
            void cargarPedidos();
          }}
        >
          <div className="col-12 col-md-3">
            <label className="form-label fw-semibold">Estado</label>
            <select
              className="artemiz-select mb-0"
              value={filtroEstado}
              onChange={(evento) => setFiltroEstado(evento.target.value as '' | EstadoPedido)}
            >
              <option value="">Todos</option>
              {ESTADOS_FILTRO.map((estado) => (
                <option key={estado} value={estado}>
                  {etiquetaEstado(estado)}
                </option>
              ))}
            </select>
          </div>

          <div className="col-12 col-md-3">
            <label className="form-label fw-semibold">Buscar</label>
            <input
              className="artemiz-input mb-0"
              placeholder="Cliente, pedido o ubicacion"
              value={filtroBuscar}
              onChange={(evento) => setFiltroBuscar(evento.target.value)}
            />
          </div>

          <div className="col-6 col-md-2">
            <label className="form-label fw-semibold">Desde</label>
            <input
              type="date"
              className="artemiz-input mb-0"
              value={filtroDesde}
              onChange={(evento) => setFiltroDesde(evento.target.value)}
            />
          </div>

          <div className="col-6 col-md-2">
            <label className="form-label fw-semibold">Hasta</label>
            <input
              type="date"
              className="artemiz-input mb-0"
              value={filtroHasta}
              onChange={(evento) => setFiltroHasta(evento.target.value)}
            />
          </div>

          <div className="col-12 col-md-2 d-flex gap-2">
            <button type="submit" className="btn btn-outline-secondary flex-grow-1" disabled={cargando}>
              {cargando ? 'Buscando...' : 'Buscar'}
            </button>
            <button type="button" className="btn btn-outline-secondary" onClick={limpiarFiltros}>
              Limpiar
            </button>
          </div>
        </form>
      </div>

      <div className="artemiz-card">
        <Tabla
          columnas={columnas}
          datos={pedidos}
          obtenerLlave={(pedido) => pedido.id}
          mensajeVacio="No hay pedidos para los filtros seleccionados"
        />
      </div>

      <Modal
        titulo="Agendar nuevo pedido"
        visible={modalAbierto}
        onCerrar={() => setModalAbierto(false)}
      >
        <form onSubmit={(evento) => void crearPedido(evento)}>
          <div className="mb-3">
            <span className="form-label fw-semibold d-block">Cliente</span>
            <div className="d-flex flex-wrap gap-3">
              <label className="d-flex align-items-center gap-2">
                <input
                  type="radio"
                  name="modoCliente"
                  checked={modoCliente === 'existente'}
                  onChange={() => setModoCliente('existente')}
                />
                Cliente existente
              </label>
              <label className="d-flex align-items-center gap-2">
                <input
                  type="radio"
                  name="modoCliente"
                  checked={modoCliente === 'nuevo'}
                  onChange={() => setModoCliente('nuevo')}
                />
                Cliente nuevo
              </label>
            </div>
          </div>

          {modoCliente === 'existente' ? (
            <div className="mb-3">
              <label className="form-label fw-semibold">Seleccionar cliente</label>
              <select
                className="artemiz-select"
                value={clienteId}
                onChange={(evento) =>
                  setClienteId(evento.target.value ? Number(evento.target.value) : '')
                }
                required
              >
                <option value="">Selecciona un cliente</option>
                {clientes.map((cliente) => (
                  <option key={cliente.id} value={cliente.id}>
                    {cliente.nombre}
                    {cliente.telefono ? ` - ${cliente.telefono}` : ''}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="artemiz-card" style={{ backgroundColor: '#faf7f8' }}>
              <label className="form-label fw-semibold">Nombre del cliente</label>
              <input
                className="artemiz-input"
                value={clienteNombre}
                onChange={(evento) => setClienteNombre(evento.target.value)}
                required
              />

              <label className="form-label fw-semibold">Telefono</label>
              <input
                className="artemiz-input"
                value={clienteTelefono}
                onChange={(evento) => setClienteTelefono(evento.target.value)}
              />
            </div>
          )}

          <div className="row g-2">
            <div className="col-12 col-md-6">
              <label className="form-label fw-semibold">Fecha de entrega estimada</label>
              <input
                type="date"
                className="artemiz-input"
                value={fechaEntregaEstimada}
                onChange={(evento) => setFechaEntregaEstimada(evento.target.value)}
              />
            </div>

            <div className="col-12 col-md-6">
              <label className="form-label fw-semibold">Ubicacion de entrega</label>
              <select
                className="artemiz-select"
                value={ubicacionEntrega}
                onChange={(evento) => {
                  const valor = evento.target.value;
                  setUbicacionEntrega(valor);
                  if (valor !== UbicacionEntrega.DELIVERY) {
                    setDireccionEntrega('');
                    setComisionEntrega(0);
                  }
                }}
              >
                <option value="">Selecciona una ubicacion</option>
                {OPCIONES_UBICACION.map((opcion) => (
                  <option key={opcion} value={opcion}>
                    {opcion}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {ubicacionEntrega === UbicacionEntrega.DELIVERY && (
            <div className="artemiz-card" style={{ backgroundColor: '#faf7f8' }}>
              <label className="form-label fw-semibold">Direccion exacta de entrega</label>
              <textarea
                className="artemiz-textarea"
                rows={2}
                placeholder="Calle, numero, referencia"
                value={direccionEntrega}
                onChange={(evento) => setDireccionEntrega(evento.target.value)}
                required
              />

              <label className="form-label fw-semibold">Comision de delivery (Bs.)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="artemiz-input"
                value={comisionEntrega}
                onChange={(evento) => setComisionEntrega(Number(evento.target.value))}
              />
              <div className="text-muted small">
                La comision se acredita al usuario de ventas / delivery al confirmar la entrega.
              </div>
            </div>
          )}

          <div className="form-check mb-3">
            <input
              className="form-check-input"
              type="checkbox"
              id="deliveryEspecial"
              checked={deliveryEspecial}
              onChange={(evento) => setDeliveryEspecial(evento.target.checked)}
            />
            <label className="form-check-label fw-semibold" htmlFor="deliveryEspecial">
              Marcar como delivery especial
            </label>
          </div>

          <div className="d-flex justify-content-between align-items-center mb-2">
            <span className="form-label fw-semibold mb-0">Productos del pedido</span>
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={agregarItem}>
              Agregar producto
            </button>
          </div>

          {items.map((item, indice) => (
            <div className="row g-2 align-items-end mb-2" key={indice}>
              <div className="col-12 col-md-7">
                <select
                  className="artemiz-select mb-0"
                  value={item.productoId}
                  onChange={(evento) =>
                    actualizarItem(indice, {
                      productoId: evento.target.value ? Number(evento.target.value) : '',
                    })
                  }
                  required
                >
                  <option value="">Selecciona un producto</option>
                  {productos.map((producto) => (
                    <option key={producto.id} value={producto.id}>
                      {producto.nombre} - Bs. {Number(producto.precioVenta).toFixed(2)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-6 col-md-3">
                <input
                  type="number"
                  min="1"
                  className="artemiz-input mb-0"
                  value={item.cantidad}
                  onChange={(evento) =>
                    actualizarItem(indice, { cantidad: Number(evento.target.value) })
                  }
                  required
                />
              </div>

              <div className="col-6 col-md-2">
                <button
                  type="button"
                  className="btn btn-outline-danger w-100"
                  onClick={() => quitarItem(indice)}
                  disabled={items.length === 1}
                >
                  Quitar
                </button>
              </div>
            </div>
          ))}

          <div className="artemiz-alerta-banner mt-3">
            <strong>Total estimado: Bs. {totalEstimado.toFixed(2)}</strong>
            <div className="small">
              Agendar el pedido no descuenta inventario. El stock se mueve al completar la
              produccion.
            </div>
          </div>

          <button type="submit" className="button-53 w-100">
            Registrar pedido
          </button>
        </form>
      </Modal>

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
