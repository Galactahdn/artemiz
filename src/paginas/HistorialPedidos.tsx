import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Tabla, type ColumnaTabla } from '../componentes/Tabla';
import { Modal } from '../componentes/Modal';
import { pedidosService } from '../servicios/pedidos.service';
import { UbicacionEntrega, type Pedido } from '../types';

type TipoReporte = 'ventas' | 'ganancias' | 'productos';

const REPORTES: Array<{ id: TipoReporte; nombre: string; descripcion: string }> = [
  {
    id: 'ventas',
    nombre: 'Reporte de ventas (PDF)',
    descripcion: 'Listado de pedidos entregados con su total facturado.',
  },
  {
    id: 'ganancias',
    nombre: 'Reporte de ganancias (PDF)',
    descripcion: 'Ventas menos las comisiones de delivery registradas.',
  },
  {
    id: 'productos',
    nombre: 'Reporte de productos mas vendidos (PDF)',
    descripcion: 'Unidades e ingresos agrupados por producto.',
  },
];

interface ProductoVendido {
  nombre: string;
  cantidad: number;
  total: number;
}

function formatearFecha(fecha: string | null | undefined): string {
  if (!fecha) return 'Sin fecha';
  return new Date(fecha).toLocaleDateString();
}

function sumarTotal(pedidos: Pedido[]): number {
  return pedidos.reduce((total, pedido) => total + Number(pedido.total), 0);
}

function rangoReporte(desde: string, hasta: string): string {
  if (desde && hasta) return `Periodo: ${desde} al ${hasta}`;
  if (desde) return `Periodo: desde ${desde}`;
  if (hasta) return `Periodo: hasta ${hasta}`;
  return 'Periodo: historial completo';
}

function crearDocumento(titulo: string, detalle: string): jsPDF {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const ancho = doc.internal.pageSize.getWidth();

  doc.setFillColor(86, 57, 89);
  doc.rect(0, 0, ancho, 70, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text('ARTEMIZ', 40, 34);
  doc.setFontSize(11);
  doc.text(titulo, 40, 54);

  doc.setTextColor(40, 40, 40);
  doc.setFontSize(9);
  const lineas = doc.splitTextToSize(detalle, ancho - 80);
  doc.text(lineas, 40, 92);

  return doc;
}

function agregarPie(doc: jsPDF): void {
  const totalPaginas = doc.getNumberOfPages();
  const alto = doc.internal.pageSize.getHeight();

  for (let pagina = 1; pagina <= totalPaginas; pagina += 1) {
    doc.setPage(pagina);
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text(`Artemiz - pagina ${pagina} de ${totalPaginas}`, 40, alto - 24);
  }
}

function agruparProductos(pedidos: Pedido[]): ProductoVendido[] {
  const mapa = new Map<number, ProductoVendido>();

  for (const pedido of pedidos) {
    for (const detalle of pedido.detalles ?? []) {
      const actual = mapa.get(detalle.productoId) ?? {
        nombre: detalle.producto?.nombre ?? `Producto #${detalle.productoId}`,
        cantidad: 0,
        total: 0,
      };

      actual.cantidad += Number(detalle.cantidad);
      actual.total += Number(detalle.precioUnitario) * Number(detalle.cantidad);
      mapa.set(detalle.productoId, actual);
    }
  }

  return Array.from(mapa.values()).sort((a, b) => b.cantidad - a.cantidad);
}

function generarReporteVentas(pedidos: Pedido[], desde: string, hasta: string): void {
  const total = sumarTotal(pedidos);
  const doc = crearDocumento(
    'Reporte de ventas',
    `${rangoReporte(desde, hasta)} | Pedidos: ${pedidos.length} | Total facturado: Bs. ${total.toFixed(2)}`,
  );

  autoTable(doc, {
    startY: 118,
    head: [['Pedido', 'Cliente', 'Fecha entrega', 'Ubicacion', 'Total (Bs.)']],
    body: pedidos.map((pedido) => [
      `#${pedido.id}`,
      pedido.cliente?.nombre ?? 'Sin cliente',
      formatearFecha(pedido.fechaEntregado),
      pedido.ubicacionEntrega ?? 'Sin ubicacion',
      Number(pedido.total).toFixed(2),
    ]),
    styles: { fontSize: 8, cellPadding: 4 },
    headStyles: { fillColor: [156, 64, 101], textColor: [255, 255, 255] },
    alternateRowStyles: { fillColor: [246, 239, 239] },
    margin: { left: 40, right: 40 },
  });

  agregarPie(doc);
  doc.save('reporte-ventas.pdf');
}

function generarReporteGanancias(pedidos: Pedido[], desde: string, hasta: string): void {
  const totalVentas = sumarTotal(pedidos);
  const totalComisiones = pedidos.reduce(
    (total, pedido) => total + Number(pedido.comisionEntrega ?? 0),
    0,
  );
  const ganancia = totalVentas - totalComisiones;

  const doc = crearDocumento(
    'Reporte de ganancias',
    `${rangoReporte(desde, hasta)} | Ventas: Bs. ${totalVentas.toFixed(2)} | Comisiones: Bs. ${totalComisiones.toFixed(2)} | Ganancia estimada: Bs. ${ganancia.toFixed(2)}`,
  );

  autoTable(doc, {
    startY: 118,
    head: [['Pedido', 'Cliente', 'Total (Bs.)', 'Comision (Bs.)', 'Ganancia (Bs.)']],
    body: pedidos.map((pedido) => {
      const totalPedido = Number(pedido.total);
      const comision = Number(pedido.comisionEntrega ?? 0);

      return [
        `#${pedido.id}`,
        pedido.cliente?.nombre ?? 'Sin cliente',
        totalPedido.toFixed(2),
        comision.toFixed(2),
        (totalPedido - comision).toFixed(2),
      ];
    }),
    styles: { fontSize: 8, cellPadding: 4 },
    headStyles: { fillColor: [156, 64, 101], textColor: [255, 255, 255] },
    alternateRowStyles: { fillColor: [246, 239, 239] },
    margin: { left: 40, right: 40 },
  });

  agregarPie(doc);
  doc.save('reporte-ganancias.pdf');
}

function generarReporteProductos(pedidos: Pedido[], desde: string, hasta: string): void {
  const productos = agruparProductos(pedidos);
  const totalUnidades = productos.reduce((total, producto) => total + producto.cantidad, 0);
  const totalIngresos = productos.reduce((total, producto) => total + producto.total, 0);

  const doc = crearDocumento(
    'Reporte de productos mas vendidos',
    `${rangoReporte(desde, hasta)} | Productos: ${productos.length} | Unidades: ${totalUnidades} | Ingresos: Bs. ${totalIngresos.toFixed(2)}`,
  );

  autoTable(doc, {
    startY: 118,
    head: [['Producto', 'Unidades', 'Ingresos (Bs.)']],
    body: productos.map((producto) => [
      producto.nombre,
      String(producto.cantidad),
      producto.total.toFixed(2),
    ]),
    styles: { fontSize: 8, cellPadding: 4 },
    headStyles: { fillColor: [156, 64, 101], textColor: [255, 255, 255] },
    alternateRowStyles: { fillColor: [246, 239, 239] },
    margin: { left: 40, right: 40 },
  });

  agregarPie(doc);
  doc.save('reporte-productos.pdf');
}

export function HistorialPedidos() {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [buscar, setBuscar] = useState('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [modalReportes, setModalReportes] = useState(false);
  const [reporteDesde, setReporteDesde] = useState('');
  const [reporteHasta, setReporteHasta] = useState('');
  const [mensajeReporte, setMensajeReporte] = useState<string | null>(null);
  const [generandoReporte, setGenerandoReporte] = useState<TipoReporte | null>(null);

  function abrirReportes(): void {
    setMensajeReporte(null);
    setModalReportes(true);
  }

  async function cargar(): Promise<void> {
    setCargando(true);
    setError(null);
    try {
      setPedidos(
        await pedidosService.listarHistorial({
          buscar: buscar.trim() || undefined,
          desde: desde || undefined,
          hasta: hasta || undefined,
        }),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al listar el historial');
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    void cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function limpiar(evento: FormEvent): void {
    evento.preventDefault();
    setBuscar('');
    setDesde('');
    setHasta('');
    setTimeout(() => {
      void pedidosService
        .listarHistorial()
        .then(setPedidos)
        .catch((err) =>
          setError(err instanceof Error ? err.message : 'Error al listar el historial'),
        );
    }, 0);
  }

  async function generarReporte(tipo: TipoReporte): Promise<void> {
    setMensajeReporte(null);

    if (reporteDesde && reporteHasta && reporteDesde > reporteHasta) {
      setMensajeReporte('La fecha inicial no puede ser posterior a la fecha final.');
      return;
    }

    setGenerandoReporte(tipo);

    try {
      const datos = await pedidosService.listarHistorial({
        desde: reporteDesde || undefined,
        hasta: reporteHasta || undefined,
      });

      if (datos.length === 0) {
        setMensajeReporte('No hay pedidos entregados en el rango seleccionado.');
        return;
      }

      if (tipo === 'ventas') {
        generarReporteVentas(datos, reporteDesde, reporteHasta);
      } else if (tipo === 'ganancias') {
        generarReporteGanancias(datos, reporteDesde, reporteHasta);
      } else {
        generarReporteProductos(datos, reporteDesde, reporteHasta);
      }

      setMensajeReporte('Reporte PDF generado correctamente.');
    } catch (err) {
      setMensajeReporte(err instanceof Error ? err.message : 'Error al generar el reporte');
    } finally {
      setGenerandoReporte(null);
    }
  }

  const datosMensuales = useMemo(() => {
    const mapa = new Map<string, { clave: string; total: number; pedidos: number }>();

    for (const pedido of pedidos) {
      const fecha = pedido.fechaEntregado ?? pedido.fechaPedido;
      const fechaObjeto = new Date(fecha);
      if (Number.isNaN(fechaObjeto.getTime())) continue;

      const clave = `${fechaObjeto.getFullYear()}-${String(fechaObjeto.getMonth() + 1).padStart(2, '0')}`;
      const actual = mapa.get(clave) ?? { clave, total: 0, pedidos: 0 };
      actual.total += Number(pedido.total);
      actual.pedidos += 1;
      mapa.set(clave, actual);
    }

    const formato = new Intl.DateTimeFormat('es', { month: 'short', year: '2-digit' });

    return Array.from(mapa.values())
      .sort((a, b) => a.clave.localeCompare(b.clave))
      .slice(-6)
      .map((item) => ({
        ...item,
        mes: formato.format(new Date(`${item.clave}-01T00:00:00`)),
      }));
  }, [pedidos]);

  const totalHistorial = sumarTotal(pedidos);
  const ticketPromedio = pedidos.length > 0 ? totalHistorial / pedidos.length : 0;
  const ultimaEntrega = pedidos[0]?.fechaEntregado
    ? formatearFecha(pedidos[0].fechaEntregado)
    : 'Sin registros';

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
      render: (pedido) => formatearFecha(pedido.fechaPedido),
    },
    {
      encabezado: 'Fecha entregado',
      render: (pedido) => formatearFecha(pedido.fechaEntregado),
    },
    {
      encabezado: 'Ubicacion',
      render: (pedido) => (
        <div>
          <div>{pedido.ubicacionEntrega ?? 'Sin ubicacion'}</div>
          {pedido.ubicacionEntrega === UbicacionEntrega.DELIVERY && pedido.direccionEntrega && (
            <div className="text-muted small">{pedido.direccionEntrega}</div>
          )}
        </div>
      ),
    },
    {
      encabezado: 'Comision delivery',
      render: (pedido) =>
        pedido.ubicacionEntrega === UbicacionEntrega.DELIVERY
          ? `Bs. ${Number(pedido.comisionEntrega ?? 0).toFixed(2)}`
          : '-',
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
      render: () => <span className="artemiz-badge artemiz-badge-entregado">Entregado</span>,
    },
  ];

  return (
    <div className="container mt-4">
      <div className="artemiz-encabezado-pagina d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-3">
        <div>
          <h5 className="artemiz-titulo-seccion m-0">Historial de Pedidos</h5>
          <p className="text-muted mb-0 small">
            Consulta los pedidos entregados por cliente, numero de pedido o ubicacion.
          </p>
        </div>
        <button
          className="button-53"
          style={{ width: 'auto', transform: 'rotate(0deg)', padding: '0.6rem 1.2rem' }}
          onClick={abrirReportes}
        >
          Reportes
        </button>
      </div>

      {error && <div className="artemiz-alerta-banner">{error}</div>}

      <div className="artemiz-kpi-grid">
        <div className="artemiz-kpi">
          <span className="artemiz-kpi-etiqueta">Pedidos entregados</span>
          <span className="artemiz-kpi-valor">{pedidos.length}</span>
          <span className="artemiz-kpi-detalle">Segun los filtros actuales</span>
        </div>
        <div className="artemiz-kpi artemiz-kpi--suave">
          <span className="artemiz-kpi-etiqueta">Total historico</span>
          <span className="artemiz-kpi-valor">Bs. {totalHistorial.toFixed(2)}</span>
          <span className="artemiz-kpi-detalle">Facturado en los resultados</span>
        </div>
        <div className="artemiz-kpi">
          <span className="artemiz-kpi-etiqueta">Ticket promedio</span>
          <span className="artemiz-kpi-valor">Bs. {ticketPromedio.toFixed(2)}</span>
          <span className="artemiz-kpi-detalle">Valor medio por pedido</span>
        </div>
        <div className="artemiz-kpi artemiz-kpi--suave">
          <span className="artemiz-kpi-etiqueta">Ultima entrega</span>
          <span className="artemiz-kpi-valor">{ultimaEntrega}</span>
          <span className="artemiz-kpi-detalle">Pedido entregado mas reciente</span>
        </div>
      </div>

      <div className="artemiz-card">
        <h6 className="artemiz-titulo-seccion mb-1">Ventas por mes</h6>
        <p className="text-muted small">
          Monto entregado segun los filtros actuales. Se muestran hasta los ultimos seis meses con
          actividad.
        </p>

        {datosMensuales.length === 0 ? (
          <p className="text-muted small mb-0">No hay ventas registradas para graficar.</p>
        ) : (
          <div className="artemiz-grafico">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={datosMensuales} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7dbe3" />
                <XAxis dataKey="mes" tick={{ fontSize: 12, fill: '#563959' }} />
                <YAxis
                  width={78}
                  tick={{ fontSize: 12, fill: '#563959' }}
                  tickFormatter={(valor) => `Bs. ${Number(valor).toFixed(0)}`}
                />
                <Tooltip
                  formatter={(valor) => `Bs. ${Number(valor).toFixed(2)}`}
                  labelStyle={{ color: '#563959' }}
                />
                <Bar dataKey="total" name="Ventas" fill="#9c4065" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="artemiz-card">
        <form className="row g-2 align-items-end" onSubmit={(evento) => { evento.preventDefault(); void cargar(); }}>
          <div className="col-12 col-md-4">
            <label className="form-label fw-semibold">Buscar</label>
            <input
              className="artemiz-input mb-0"
              placeholder="Cliente, pedido o ubicacion"
              value={buscar}
              onChange={(evento) => setBuscar(evento.target.value)}
            />
          </div>

          <div className="col-6 col-md-3">
            <label className="form-label fw-semibold">Desde</label>
            <input
              type="date"
              className="artemiz-input mb-0"
              value={desde}
              onChange={(evento) => setDesde(evento.target.value)}
            />
          </div>

          <div className="col-6 col-md-3">
            <label className="form-label fw-semibold">Hasta</label>
            <input
              type="date"
              className="artemiz-input mb-0"
              value={hasta}
              onChange={(evento) => setHasta(evento.target.value)}
            />
          </div>

          <div className="col-12 col-md-2 d-flex gap-2">
            <button type="submit" className="btn btn-outline-secondary flex-grow-1" disabled={cargando}>
              {cargando ? 'Buscando...' : 'Buscar'}
            </button>
            <button type="button" className="btn btn-outline-secondary" onClick={limpiar}>
              Limpiar
            </button>
          </div>
        </form>
      </div>

      <div className="artemiz-card">
        <div className="d-flex flex-column flex-md-row justify-content-between gap-2 mb-2">
          <span className="text-muted small">
            {pedidos.length} pedido(s) entregado(s)
          </span>
          <strong>Total historico: Bs. {totalHistorial.toFixed(2)}</strong>
        </div>

        <Tabla
          columnas={columnas}
          datos={pedidos}
          obtenerLlave={(pedido) => pedido.id}
          mensajeVacio="No hay pedidos entregados para los filtros seleccionados"
        />
      </div>

      <Modal titulo="Reportes" visible={modalReportes} onCerrar={() => setModalReportes(false)}>
        <div className="artemiz-card" style={{ backgroundColor: '#faf7f8' }}>
          <div className="row g-2">
            <div className="col-12 col-md-6">
              <label className="form-label fw-semibold">Fecha inicio</label>
              <input
                type="date"
                className="artemiz-input mb-0"
                value={reporteDesde}
                onChange={(evento) => setReporteDesde(evento.target.value)}
              />
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label fw-semibold">Fecha fin</label>
              <input
                type="date"
                className="artemiz-input mb-0"
                value={reporteHasta}
                onChange={(evento) => setReporteHasta(evento.target.value)}
              />
            </div>
          </div>
        </div>

        {mensajeReporte && <div className="artemiz-alerta-banner">{mensajeReporte}</div>}

        <div className="d-flex flex-column gap-2">
          {REPORTES.map((reporte) => (
            <div
              className="artemiz-card mb-0 d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2"
              key={reporte.id}
            >
              <div>
                <div className="fw-semibold">{reporte.nombre}</div>
                <div className="text-muted small">{reporte.descripcion}</div>
              </div>
              <button
                type="button"
                className="button-53 button-53-secundario"
                style={{
                  width: 'auto',
                  maxWidth: 'none',
                  transform: 'rotate(0deg)',
                  padding: '0.45rem 1rem',
                  fontSize: '0.9rem',
                  lineHeight: '1.4rem',
                }}
                onClick={() => void generarReporte(reporte.id)}
                disabled={generandoReporte !== null}
              >
                {generandoReporte === reporte.id ? 'Generando...' : 'Generar reporte'}
              </button>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
