import { type FormEvent, useEffect, useState } from 'react';
import { Tabla, type ColumnaTabla } from '../componentes/Tabla';
import { Modal } from '../componentes/Modal';
import { productosService } from '../servicios/productos.service';
import { empleadosService } from '../servicios/empleados.service';
import { tareasService } from '../servicios/tareas.service';
import { CategoriaProduccion, type Empleado, type Producto, type Tarea } from '../types';

interface SelectorProduccionProps {
  empleados: Empleado[];
  tareas: Tarea[];
  empleadoId: number | '';
  tareaId: number | '';
  onCambio: (empleadoId: number | '', tareaId: number | '') => void;
  ayuda: string;
}

function SelectorProduccion({
  empleados,
  tareas,
  empleadoId,
  tareaId,
  onCambio,
  ayuda,
}: SelectorProduccionProps) {
  const empleado = empleados.find((actual) => actual.id === empleadoId);
  const tareasDisponibles = empleado
    ? tareas.filter((tarea) => tarea.categoria === empleado.categoria)
    : tareas;

  return (
    <div className="artemiz-card" style={{ backgroundColor: '#faf7f8' }}>
      <span className="form-label fw-semibold d-block">Registrar produccion (opcional)</span>

      <div className="row g-2">
        <div className="col-12 col-md-6">
          <label className="form-label small fw-semibold">Empleado</label>
          <select
            className="artemiz-select mb-0"
            value={empleadoId}
            onChange={(evento) =>
              onCambio(evento.target.value ? Number(evento.target.value) : '', '')
            }
          >
            <option value="">Sin empleado</option>
            {empleados
              .filter((actual) => actual.activo)
              .map((actual) => (
                <option key={actual.id} value={actual.id}>
                  {actual.nombre}
                </option>
              ))}
          </select>
        </div>

        <div className="col-12 col-md-6">
          <label className="form-label small fw-semibold">Tarea</label>
          <select
            className="artemiz-select mb-0"
            value={tareaId}
            disabled={empleadoId === ''}
            onChange={(evento) =>
              onCambio(empleadoId, evento.target.value ? Number(evento.target.value) : '')
            }
          >
            <option value="">Sin tarea</option>
            {tareasDisponibles.map((tarea) => (
              <option key={tarea.id} value={tarea.id}>
                {tarea.nombre} - Bs. {Number(tarea.tarifaUnitaria).toFixed(2)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="text-muted small mt-2">{ayuda}</div>
    </div>
  );
}

function datosProduccion(
  empleadoId: number | '',
  tareaId: number | '',
): { empleadoId?: number; tareaId?: number } {
  if (empleadoId === '' && tareaId === '') return {};
  if (empleadoId === '' || tareaId === '') {
    throw new Error('Selecciona el empleado y la tarea para registrar la produccion');
  }
  return { empleadoId: Number(empleadoId), tareaId: Number(tareaId) };
}

export function GestionProductos() {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [tareas, setTareas] = useState<Tarea[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [modalNuevoAbierto, setModalNuevoAbierto] = useState(false);
  const [nombre, setNombre] = useState('');
  const [tipo, setTipo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [precioVenta, setPrecioVenta] = useState(0);
  const [precioDocena, setPrecioDocena] = useState(0);
  const [stockMinimo, setStockMinimo] = useState(0);
  const [stockInicial, setStockInicial] = useState(0);
  const [stockListoInicial, setStockListoInicial] = useState(0);
  const [nuevoEmpleadoId, setNuevoEmpleadoId] = useState<number | ''>('');
  const [nuevoTareaId, setNuevoTareaId] = useState<number | ''>('');

  const [productoExistencias, setProductoExistencias] = useState<Producto | null>(null);
  const [cantidadExistencias, setCantidadExistencias] = useState(0);
  const [existenciasEmpleadoId, setExistenciasEmpleadoId] = useState<number | ''>('');
  const [existenciasTareaId, setExistenciasTareaId] = useState<number | ''>('');

  const [productoStock, setProductoStock] = useState<Producto | null>(null);
  const [cantidadBase, setCantidadBase] = useState(0);
  const [cantidadLista, setCantidadLista] = useState(0);
  const [stockEmpleadoId, setStockEmpleadoId] = useState<number | ''>('');
  const [stockTareaId, setStockTareaId] = useState<number | ''>('');

  const [productoPrecio, setProductoPrecio] = useState<Producto | null>(null);
  const [nuevoPrecio, setNuevoPrecio] = useState(0);
  const [nuevoPrecioDocena, setNuevoPrecioDocena] = useState(0);

  async function cargar(): Promise<void> {
    setCargando(true);
    setError(null);
    try {
      const [productosData, empleadosData, tareasData] = await Promise.all([
        productosService.listar(),
        empleadosService.listar(),
        tareasService.listar(),
      ]);
      setProductos(productosData);
      setEmpleados(
        empleadosData.filter(
          (empleado) =>
            empleado.categoria === CategoriaProduccion.COSTURA ||
            empleado.categoria === CategoriaProduccion.SUBLIMADO,
        ),
      );
      setTareas(tareasData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error cargando productos');
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    void cargar();
  }, []);

  function limpiarFormulario(): void {
    setNombre('');
    setTipo('');
    setDescripcion('');
    setPrecioVenta(0);
    setPrecioDocena(0);
    setStockMinimo(0);
    setStockInicial(0);
    setStockListoInicial(0);
    setNuevoEmpleadoId('');
    setNuevoTareaId('');
  }

  async function crearProducto(evento: FormEvent): Promise<void> {
    evento.preventDefault();
    setError(null);
    setMensaje(null);

    try {
      const produccion = datosProduccion(nuevoEmpleadoId, nuevoTareaId);
      await productosService.crear({
        nombre: nombre.trim(),
        tipo: tipo.trim() || undefined,
        descripcion: descripcion.trim() || undefined,
        precioVenta,
        precioDocena,
        stockMinimo,
        stockInicial,
        stockListoInicial,
        ...produccion,
      });
      setModalNuevoAbierto(false);
      limpiarFormulario();
      setMensaje('Producto registrado correctamente');
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear producto');
    }
  }

  async function confirmarExistencias(evento: FormEvent): Promise<void> {
    evento.preventDefault();
    if (!productoExistencias) return;
    setError(null);
    setMensaje(null);

    try {
      const produccion = datosProduccion(existenciasEmpleadoId, existenciasTareaId);
      await productosService.agregarExistencias(
        productoExistencias.id,
        cantidadExistencias,
        produccion,
      );
      setProductoExistencias(null);
      setCantidadExistencias(0);
      setExistenciasEmpleadoId('');
      setExistenciasTareaId('');
      setMensaje('Existencias agregadas al stock base');
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al agregar existencias');
    }
  }

  async function confirmarStock(evento: FormEvent): Promise<void> {
    evento.preventDefault();
    if (!productoStock) return;
    setError(null);
    setMensaje(null);

    try {
      const produccion = datosProduccion(stockEmpleadoId, stockTareaId);
      await productosService.actualizarStock(productoStock.id, {
        cantidadBase,
        cantidadLista,
        ...produccion,
      });
      setProductoStock(null);
      setStockEmpleadoId('');
      setStockTareaId('');
      setMensaje('Stock actualizado correctamente');
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al actualizar el stock');
    }
  }

  async function confirmarPrecio(evento: FormEvent): Promise<void> {
    evento.preventDefault();
    if (!productoPrecio) return;
    setError(null);
    setMensaje(null);

    try {
      await productosService.actualizarPrecio(productoPrecio.id, {
        precioVenta: nuevoPrecio,
        precioDocena: nuevoPrecioDocena,
      });
      setProductoPrecio(null);
      setMensaje('Precio actualizado correctamente');
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al actualizar precio');
    }
  }

  async function eliminar(id: number): Promise<void> {
    if (!window.confirm('¿Desactivar este producto?')) return;
    setError(null);
    setMensaje(null);

    try {
      await productosService.eliminar(id);
      setMensaje('Producto desactivado');
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar producto');
    }
  }

  function abrirStock(producto: Producto): void {
    setProductoStock(producto);
    setCantidadBase(Number(producto.stock?.cantidadBase ?? 0));
    setCantidadLista(Number(producto.stock?.cantidadLista ?? 0));
    setStockEmpleadoId('');
    setStockTareaId('');
  }

  function abrirPrecio(producto: Producto): void {
    setProductoPrecio(producto);
    setNuevoPrecio(Number(producto.precioVenta));
    setNuevoPrecioDocena(Number(producto.precioDocena ?? 0));
  }

  const productosFiltrados = productos.filter((producto) => {
    const texto = busqueda.trim().toLowerCase();
    if (!texto) return true;
    return (
      producto.nombre.toLowerCase().includes(texto) ||
      (producto.tipo ?? '').toLowerCase().includes(texto)
    );
  });

  const productosBajoMinimo = productos.filter(
    (producto) =>
      Number(producto.stock?.cantidadBase ?? 0) <= Number(producto.stockMinimo),
  );

  const columnas: ColumnaTabla<Producto>[] = [
    {
      encabezado: 'Producto',
      render: (producto) => (
        <div>
          <strong>{producto.nombre}</strong>
          {producto.tipo && <div className="text-muted small">{producto.tipo}</div>}
          {producto.descripcion && (
            <div className="text-muted small" style={{ maxWidth: '340px' }}>
              {producto.descripcion}
            </div>
          )}
        </div>
      ),
    },
    {
      encabezado: 'Precio venta',
      render: (producto) => (
        <div>
          <div>Bs. {Number(producto.precioVenta).toFixed(2)}</div>
          <div className="text-muted small">
            Docena: Bs. {Number(producto.precioDocena ?? 0).toFixed(2)}
          </div>
        </div>
      ),
    },
    {
      encabezado: 'Stock base',
      render: (producto) => Number(producto.stock?.cantidadBase ?? 0),
    },
    {
      encabezado: 'Stock listo',
      render: (producto) => Number(producto.stock?.cantidadLista ?? 0),
    },
    {
      encabezado: 'Stock minimo',
      render: (producto) => Number(producto.stockMinimo),
    },
    {
      encabezado: 'Estado',
      render: (producto) => {
        const bajoMinimo =
          Number(producto.stock?.cantidadBase ?? 0) <= Number(producto.stockMinimo);
        return (
          <span
            className={`artemiz-badge ${bajoMinimo ? 'artemiz-badge-urgente' : 'artemiz-badge-listo'}`}
          >
            {bajoMinimo ? 'Reponer' : 'Normal'}
          </span>
        );
      },
    },
    {
      encabezado: 'Acciones',
      render: (producto) => (
        <div className="d-flex flex-wrap gap-2">
          <button className="btn btn-sm btn-outline-secondary" onClick={() => abrirStock(producto)}>
            Ajustar stock
          </button>
          <button
            className="btn btn-sm btn-outline-secondary"
            onClick={() => {
              setProductoExistencias(producto);
              setCantidadExistencias(0);
              setExistenciasEmpleadoId('');
              setExistenciasTareaId('');
            }}
          >
            Agregar a base
          </button>
          <button className="btn btn-sm btn-outline-secondary" onClick={() => abrirPrecio(producto)}>
            Precio
          </button>
          <button className="btn btn-sm btn-outline-danger" onClick={() => void eliminar(producto.id)}>
            Eliminar
          </button>
        </div>
      ),
    },
  ];

  const totalStockBase = productos.reduce(
    (total, producto) => total + Number(producto.stock?.cantidadBase ?? 0),
    0,
  );

  const totalStockListo = productos.reduce(
    (total, producto) => total + Number(producto.stock?.cantidadLista ?? 0),
    0,
  );

  return (
    <div className="container mt-4">
      <div className="artemiz-encabezado-pagina d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-3">
        <div>
          <h5 className="artemiz-titulo-seccion m-0">Gestion de Productos</h5>
          <p className="text-muted mb-0 small">
            Inventario dividido en stock base y stock listo para entrega.
          </p>
        </div>
        <button
          className="button-53"
          style={{ width: 'auto', transform: 'rotate(0deg)', padding: '0.6rem 1.2rem' }}
          onClick={() => setModalNuevoAbierto(true)}
        >
          Nuevo producto
        </button>
      </div>

      {mensaje && <div className="artemiz-alerta-banner">{mensaje}</div>}
      {error && <div className="artemiz-alerta-banner">{error}</div>}

      <div className="artemiz-kpi-grid">
        <div className="artemiz-kpi">
          <span className="artemiz-kpi-etiqueta">Productos activos</span>
          <span className="artemiz-kpi-valor">{productos.length}</span>
          <span className="artemiz-kpi-detalle">En el catalogo actual</span>
        </div>
        <div className="artemiz-kpi artemiz-kpi--suave">
          <span className="artemiz-kpi-etiqueta">Stock base</span>
          <span className="artemiz-kpi-valor">{totalStockBase.toFixed(2)}</span>
          <span className="artemiz-kpi-detalle">Unidades por producir</span>
        </div>
        <div className="artemiz-kpi">
          <span className="artemiz-kpi-etiqueta">Stock listo</span>
          <span className="artemiz-kpi-valor">{totalStockListo.toFixed(2)}</span>
          <span className="artemiz-kpi-detalle">Disponible para entrega</span>
        </div>
        <div className="artemiz-kpi artemiz-kpi--suave">
          <span className="artemiz-kpi-etiqueta">Bajo minimo</span>
          <span className="artemiz-kpi-valor">{productosBajoMinimo.length}</span>
          <span className="artemiz-kpi-detalle">Requieren reposicion</span>
        </div>
      </div>

      {productosBajoMinimo.length > 0 && (
        <div className="artemiz-alerta-banner">
          {productosBajoMinimo.length} producto(s) estan en o bajo el stock minimo. Revisa la
          seccion de alertas.
        </div>
      )}

      <div className="artemiz-card">
        <div className="row g-2 align-items-end mb-3">
          <div className="col-12 col-md-6">
            <label className="form-label fw-semibold">Buscar producto</label>
            <input
              className="artemiz-input mb-0"
              placeholder="Nombre o tipo"
              value={busqueda}
              onChange={(evento) => setBusqueda(evento.target.value)}
            />
          </div>
          <div className="col-12 col-md-6 text-md-end">
            <button className="btn btn-outline-secondary" onClick={() => void cargar()} disabled={cargando}>
              {cargando ? 'Actualizando...' : 'Actualizar lista'}
            </button>
          </div>
        </div>

        <Tabla
          columnas={columnas}
          datos={productosFiltrados}
          obtenerLlave={(producto) => producto.id}
          mensajeVacio="No hay productos para mostrar"
        />
      </div>

      <Modal
        titulo="Registrar nuevo producto"
        visible={modalNuevoAbierto}
        onCerrar={() => setModalNuevoAbierto(false)}
      >
        <form onSubmit={(evento) => void crearProducto(evento)}>
          <label className="form-label fw-semibold">Nombre</label>
          <input
            className="artemiz-input"
            placeholder="Ej: Morral basico"
            value={nombre}
            onChange={(evento) => setNombre(evento.target.value)}
            required
          />

          <label className="form-label fw-semibold">Tipo</label>
          <input
            className="artemiz-input"
            placeholder="Ej: Morral, Camisa"
            value={tipo}
            onChange={(evento) => setTipo(evento.target.value)}
          />

          <label className="form-label fw-semibold">Descripcion y dimensiones</label>
          <textarea
            className="artemiz-input"
            rows={3}
            placeholder="Ej: Dimensiones: 42 cm x 30 cm x 12 cm. Incluye portalaptop."
            value={descripcion}
            onChange={(evento) => setDescripcion(evento.target.value)}
          />

          <label className="form-label fw-semibold">Precio de venta (Bs.)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            className="artemiz-input"
            value={precioVenta}
            onChange={(evento) => setPrecioVenta(Number(evento.target.value))}
            required
          />

          <label className="form-label fw-semibold">Precio por docena (Bs.)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            className="artemiz-input"
            value={precioDocena}
            onChange={(evento) => setPrecioDocena(Number(evento.target.value))}
          />

          <label className="form-label fw-semibold">Stock minimo</label>
          <input
            type="number"
            step="0.01"
            min="0"
            className="artemiz-input"
            value={stockMinimo}
            onChange={(evento) => setStockMinimo(Number(evento.target.value))}
            required
          />

          <label className="form-label fw-semibold">Stock base inicial</label>
          <input
            type="number"
            step="0.01"
            min="0"
            className="artemiz-input"
            value={stockInicial}
            onChange={(evento) => setStockInicial(Number(evento.target.value))}
          />

          <label className="form-label fw-semibold">Stock listo inicial</label>
          <input
            type="number"
            step="0.01"
            min="0"
            className="artemiz-input"
            value={stockListoInicial}
            onChange={(evento) => setStockListoInicial(Number(evento.target.value))}
          />

          <SelectorProduccion
            empleados={empleados}
            tareas={tareas}
            empleadoId={nuevoEmpleadoId}
            tareaId={nuevoTareaId}
            onCambio={(empleadoId, tareaId) => {
              setNuevoEmpleadoId(empleadoId);
              setNuevoTareaId(tareaId);
            }}
            ayuda="Si registras stock listo inicial, indica quien realizo el trabajo para asentar la comision. La cantidad debe ser entera."
          />

          <button type="submit" className="button-53 w-100 mt-2">
            Guardar producto
          </button>
        </form>
      </Modal>

      <Modal
        titulo={`Ajustar stock de ${productoStock?.nombre ?? ''}`}
        visible={Boolean(productoStock)}
        onCerrar={() => setProductoStock(null)}
      >
        <form onSubmit={(evento) => void confirmarStock(evento)}>
          <label className="form-label fw-semibold">Cantidad base</label>
          <input
            type="number"
            step="0.01"
            min="0"
            className="artemiz-input"
            value={cantidadBase}
            onChange={(evento) => setCantidadBase(Number(evento.target.value))}
            required
          />

          <label className="form-label fw-semibold">Cantidad lista</label>
          <input
            type="number"
            step="0.01"
            min="0"
            className="artemiz-input"
            value={cantidadLista}
            onChange={(evento) => setCantidadLista(Number(evento.target.value))}
            required
          />

          <SelectorProduccion
            empleados={empleados}
            tareas={tareas}
            empleadoId={stockEmpleadoId}
            tareaId={stockTareaId}
            onCambio={(empleadoId, tareaId) => {
              setStockEmpleadoId(empleadoId);
              setStockTareaId(tareaId);
            }}
            ayuda="Si aumentas el stock listo, indica quien realizo el trabajo para asentar la comision."
          />

          <button type="submit" className="button-53 w-100">
            Guardar stock
          </button>
        </form>
      </Modal>

      <Modal
        titulo={`Agregar existencias a ${productoExistencias?.nombre ?? ''}`}
        visible={Boolean(productoExistencias)}
        onCerrar={() => setProductoExistencias(null)}
      >
        <form onSubmit={(evento) => void confirmarExistencias(evento)}>
          <label className="form-label fw-semibold">Cantidad a sumar al stock base</label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            className="artemiz-input"
            value={cantidadExistencias}
            onChange={(evento) => setCantidadExistencias(Number(evento.target.value))}
            required
          />

          <SelectorProduccion
            empleados={empleados}
            tareas={tareas}
            empleadoId={existenciasEmpleadoId}
            tareaId={existenciasTareaId}
            onCambio={(empleadoId, tareaId) => {
              setExistenciasEmpleadoId(empleadoId);
              setExistenciasTareaId(tareaId);
            }}
            ayuda="Indica quien produjo las existencias para asentar la comision. La cantidad se redondea a entero."
          />

          <button type="submit" className="button-53 w-100">
            Confirmar
          </button>
        </form>
      </Modal>

      <Modal
        titulo={`Modificar precio de ${productoPrecio?.nombre ?? ''}`}
        visible={Boolean(productoPrecio)}
        onCerrar={() => setProductoPrecio(null)}
      >
        <form onSubmit={(evento) => void confirmarPrecio(evento)}>
          <label className="form-label fw-semibold">Nuevo precio de venta (Bs.)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            className="artemiz-input"
            value={nuevoPrecio}
            onChange={(evento) => setNuevoPrecio(Number(evento.target.value))}
            required
          />

          <label className="form-label fw-semibold">Nuevo precio por docena (Bs.)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            className="artemiz-input"
            value={nuevoPrecioDocena}
            onChange={(evento) => setNuevoPrecioDocena(Number(evento.target.value))}
            required
          />

          <button type="submit" className="button-53 w-100">
            Guardar
          </button>
        </form>
      </Modal>
    </div>
  );
}
