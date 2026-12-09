import { useEffect, useState } from 'react';
import { Modal } from './Modal';
import { empleadosService } from '../servicios/empleados.service';
import { tareasService } from '../servicios/tareas.service';
import {
  CategoriaProduccion,
  CategoriaTarea,
  EstadoPedido,
  type Empleado,
  type Pedido,
  type Tarea,
} from '../types';

export interface DatosAsignacionProduccion {
  empleadoId: number;
  tareaId: number;
  observaciones?: string;
}

interface ModalAsignacionProduccionProps {
  visible: boolean;
  pedido: Pedido | null;
  estadoDestino: EstadoPedido | null;
  onCerrar: () => void;
  onConfirmar: (datos: DatosAsignacionProduccion) => Promise<void>;
}

export function requiereAsignacionProduccion(estado: EstadoPedido | null): boolean {
  return estado === EstadoPedido.SUBLIMADO || estado === EstadoPedido.COSTURA;
}

function etiquetaEstado(estado: EstadoPedido): string {
  return estado === EstadoPedido.LISTO_PARA_ENTREGA ? 'Listo para entrega' : estado;
}

function categoriaEmpleado(estado: EstadoPedido | null): CategoriaProduccion {
  return estado === EstadoPedido.COSTURA
    ? CategoriaProduccion.COSTURA
    : CategoriaProduccion.SUBLIMADO;
}

function categoriaTarea(estado: EstadoPedido | null): CategoriaTarea {
  return estado === EstadoPedido.COSTURA ? CategoriaTarea.COSTURA : CategoriaTarea.SUBLIMADO;
}

export function ModalAsignacionProduccion({
  visible,
  pedido,
  estadoDestino,
  onCerrar,
  onConfirmar,
}: ModalAsignacionProduccionProps) {
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [tareas, setTareas] = useState<Tarea[]>([]);
  const [empleadoId, setEmpleadoId] = useState<number | ''>('');
  const [tareaId, setTareaId] = useState<number | ''>('');
  const [observaciones, setObservaciones] = useState('');
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible || !requiereAsignacionProduccion(estadoDestino)) return;

    let cancelado = false;
    setEmpleados([]);
    setTareas([]);
    setEmpleadoId('');
    setTareaId('');
    setObservaciones('');
    setError(null);
    setCargando(true);

    Promise.all([
      empleadosService.listar({ categoria: categoriaEmpleado(estadoDestino) }),
      tareasService.listar({ categoria: categoriaTarea(estadoDestino) }),
    ])
      .then(([empleadosData, tareasData]) => {
        if (cancelado) return;
        setEmpleados(empleadosData);
        setTareas(tareasData);
      })
      .catch((err) => {
        if (cancelado) return;
        setError(err instanceof Error ? err.message : 'Error al cargar personal y tarifas');
      })
      .finally(() => {
        if (cancelado) return;
        setCargando(false);
      });

    return () => {
      cancelado = true;
    };
  }, [visible, estadoDestino]);

  if (!pedido || !estadoDestino || !requiereAsignacionProduccion(estadoDestino)) {
    return null;
  }

  const categoria = categoriaEmpleado(estadoDestino);
  const unidades = pedido.detalles.reduce((total, detalle) => total + detalle.cantidad, 0);
  const tareaSeleccionada = tareas.find((tarea) => tarea.id === Number(tareaId));
  const tarifa = Number(tareaSeleccionada?.tarifaUnitaria ?? 0);
  const comision = unidades * tarifa;
  const sinEmpleados = !cargando && empleados.length === 0;
  const sinTareas = !cargando && tareas.length === 0;

  async function confirmar(): Promise<void> {
    setError(null);

    if (empleadoId === '') {
      setError('Selecciona el empleado que realizo la etapa');
      return;
    }

    if (tareaId === '') {
      setError('Selecciona la tarea realizada para calcular la comision');
      return;
    }

    setGuardando(true);
    try {
      await onConfirmar({
        empleadoId: Number(empleadoId),
        tareaId: Number(tareaId),
        observaciones: observaciones.trim() || undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar la asignacion');
    } finally {
      setGuardando(false);
    }
  }

  function cerrar(): void {
    if (guardando) return;
    onCerrar();
  }

  return (
    <Modal
      titulo={`Asignar ${categoria} - Pedido #${pedido.id}`}
      visible={visible}
      onCerrar={cerrar}
    >
      <form
        onSubmit={(evento) => {
          evento.preventDefault();
          void confirmar();
        }}
      >
        <div className="artemiz-card" style={{ backgroundColor: '#faf7f8' }}>
          <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
            <div>
              <div className="fw-semibold">{pedido.cliente?.nombre ?? 'Sin cliente'}</div>
              <div className="text-muted small">
                {etiquetaEstado(pedido.estado)} a {etiquetaEstado(estadoDestino)}
              </div>
            </div>
            <span className="artemiz-badge artemiz-badge-proceso">
              {unidades} {unidades === 1 ? 'unidad' : 'unidades'}
            </span>
          </div>

          <ul className="mb-0 ps-3 small">
            {pedido.detalles.map((detalle) => (
              <li key={detalle.id}>
                {detalle.cantidad} x{' '}
                {detalle.producto?.nombre ?? `Producto ${detalle.productoId}`}
              </li>
            ))}
          </ul>
        </div>

        {error && <div className="artemiz-alerta-banner">{error}</div>}

        <label className="form-label fw-semibold">Empleado de {categoria}</label>
        <select
          className="artemiz-select"
          value={empleadoId}
          onChange={(evento) =>
            setEmpleadoId(evento.target.value ? Number(evento.target.value) : '')
          }
          disabled={cargando || sinEmpleados || guardando}
          required
        >
          <option value="">{cargando ? 'Cargando empleados...' : 'Selecciona un empleado'}</option>
          {empleados.map((empleado) => (
            <option key={empleado.id} value={empleado.id}>
              {empleado.nombre}
            </option>
          ))}
        </select>
        {sinEmpleados && (
          <div className="text-muted small mb-3">
            No hay empleados activos de {categoria}. Registralos en Personal.
          </div>
        )}

        <label className="form-label fw-semibold">Tarea y tarifa</label>
        <select
          className="artemiz-select"
          value={tareaId}
          onChange={(evento) =>
            setTareaId(evento.target.value ? Number(evento.target.value) : '')
          }
          disabled={cargando || sinTareas || guardando}
          required
        >
          <option value="">{cargando ? 'Cargando tareas...' : 'Selecciona una tarea'}</option>
          {tareas.map((tarea) => (
            <option key={tarea.id} value={tarea.id}>
              {tarea.nombre} - Bs. {Number(tarea.tarifaUnitaria).toFixed(2)} por unidad
            </option>
          ))}
        </select>
        {sinTareas && (
          <div className="text-muted small mb-3">
            No hay tareas activas de {categoria}. Registralas en Tareas y Tarifas.
          </div>
        )}

        <label className="form-label fw-semibold">Observaciones (opcional)</label>
        <textarea
          className="artemiz-textarea"
          rows={2}
          maxLength={500}
          placeholder="Detalles del trabajo realizado"
          value={observaciones}
          onChange={(evento) => setObservaciones(evento.target.value)}
          disabled={guardando}
        />

        <div className="artemiz-alerta-banner">
          <div className="d-flex justify-content-between align-items-center gap-2">
            <span className="fw-semibold">Comision a generar</span>
            <strong>Bs. {comision.toFixed(2)}</strong>
          </div>
          <div className="small">
            {unidades} {unidades === 1 ? 'unidad' : 'unidades'} x Bs. {tarifa.toFixed(2)} de
            tarifa unitaria
          </div>
        </div>

        <div className="d-flex gap-2">
          <button
            type="button"
            className="btn btn-outline-secondary flex-grow-1"
            onClick={cerrar}
            disabled={guardando}
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="button-53 flex-grow-1"
            style={{ transform: 'rotate(0deg)', padding: '0.6rem 1rem', maxWidth: 'none' }}
            disabled={guardando || cargando || sinEmpleados || sinTareas}
          >
            {guardando ? 'Guardando...' : `Confirmar ${etiquetaEstado(estadoDestino)}`}
          </button>
        </div>
      </form>
    </Modal>
  );
}
