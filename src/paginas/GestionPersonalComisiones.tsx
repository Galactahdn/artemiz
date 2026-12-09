import { type FormEvent, useEffect, useState } from 'react';
import { Tabla, type ColumnaTabla } from '../componentes/Tabla';
import { Modal } from '../componentes/Modal';
import { useAuth } from '../contexto/AuthContext';
import { empleadosService, type CrearEmpleadoPayload } from '../servicios/empleados.service';
import { tareasService } from '../servicios/tareas.service';
import { comisionesService } from '../servicios/comisiones.service';
import { evaluarFuerzaPassword } from '../utilidades/password';
import {
  CategoriaProduccion,
  CategoriaTarea,
  RolUsuario,
  TipoMovimientoComision,
  type Comision,
  type Empleado,
  type PersonalConsolidado,
  type RegistroTrabajo,
  type ResumenComision,
  type Tarea,
} from '../types';

type Seccion = 'personal' | 'tareas' | 'comisiones';

const SECCIONES: Array<{ id: Seccion; etiqueta: string }> = [
  { id: 'personal', etiqueta: 'Gestion de Personal' },
  { id: 'tareas', etiqueta: 'Tareas y Tarifas' },
  { id: 'comisiones', etiqueta: 'Control y Liquidacion' },
];

const CATEGORIAS_CON_USUARIO: CategoriaProduccion[] = [
  CategoriaProduccion.LOGISTICA,
  CategoriaProduccion.VENTAS_DELIVERY,
];

function requiereUsuario(categoria: CategoriaProduccion): boolean {
  return CATEGORIAS_CON_USUARIO.includes(categoria);
}

function moneda(valor: number | string | null | undefined): string {
  return `Bs. ${Number(valor ?? 0).toFixed(2)}`;
}

function fechaCorta(fecha?: string | null): string {
  if (!fecha) return 'Sin fecha';
  return new Date(fecha).toLocaleDateString();
}

function etiquetaCategoria(categoria: CategoriaProduccion | CategoriaTarea | null): string {
  if (!categoria) return 'Sin categoria';
  if (categoria === CategoriaTarea.DELIVERY) return 'Delivery';
  if (categoria === CategoriaProduccion.LOGISTICA) return 'Logistica';
  if (categoria === CategoriaProduccion.VENTAS_DELIVERY) return 'Ventas / Delivery';
  if (categoria === CategoriaTarea.SUBLIMADO) return 'Sublimado';
  return 'Costura';
}

function etiquetaMovimiento(tipo: TipoMovimientoComision): string {
  if (tipo === TipoMovimientoComision.LIQUIDACION) return 'Liquidacion';
  if (tipo === TipoMovimientoComision.AJUSTE_SUMA) return 'Ajuste a favor';
  return 'Ajuste en contra';
}

function nombreTrabajador(trabajo: RegistroTrabajo): string {
  return trabajo.empleado?.nombre ?? trabajo.usuario?.nombreCompleto ?? 'Sin asignar';
}

function origenTrabajo(trabajo: RegistroTrabajo): string {
  if (trabajo.pedidoId) return `Pedido #${trabajo.pedidoId}`;
  if (trabajo.productoId) {
    return trabajo.producto?.nombre ?? `Producto #${trabajo.productoId}`;
  }
  return 'General';
}

function coincideTrabajador(trabajo: RegistroTrabajo, fila: ResumenComision): boolean {
  if (fila.tipo === 'empleado') return trabajo.empleadoId === fila.id;
  return trabajo.usuarioId === fila.id;
}

export function GestionPersonalComisiones() {
  const { usuario } = useAuth();
  const esAdministrador = usuario?.rol === RolUsuario.ADMINISTRADOR;

  const [seccion, setSeccion] = useState<Seccion>('personal');
  const [personal, setPersonal] = useState<PersonalConsolidado>({ empleados: [], usuarios: [] });
  const [tareas, setTareas] = useState<Tarea[]>([]);
  const [resumen, setResumen] = useState<ResumenComision[]>([]);
  const [trabajos, setTrabajos] = useState<RegistroTrabajo[]>([]);
  const [movimientos, setMovimientos] = useState<Comision[]>([]);
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [modalEmpleado, setModalEmpleado] = useState(false);
  const [empleadoEditando, setEmpleadoEditando] = useState<Empleado | null>(null);
  const [empleadoNombre, setEmpleadoNombre] = useState('');
  const [empleadoTelefono, setEmpleadoTelefono] = useState('');
  const [empleadoCategoria, setEmpleadoCategoria] = useState<CategoriaProduccion>(
    CategoriaProduccion.COSTURA,
  );
  const [empleadoDocumento, setEmpleadoDocumento] = useState('');
  const [empleadoActivo, setEmpleadoActivo] = useState(true);
  const [cuentaUsername, setCuentaUsername] = useState('');
  const [cuentaEmail, setCuentaEmail] = useState('');
  const [cuentaPassword, setCuentaPassword] = useState('');
  const [cuentaPasswordConfirm, setCuentaPasswordConfirm] = useState('');
  const [mostrarCuentaPassword, setMostrarCuentaPassword] = useState(false);

  const [modalTarea, setModalTarea] = useState(false);
  const [tareaEditando, setTareaEditando] = useState<Tarea | null>(null);
  const [tareaNombre, setTareaNombre] = useState('');
  const [tareaCategoria, setTareaCategoria] = useState<CategoriaTarea>(
    CategoriaTarea.SUBLIMADO,
  );
  const [tareaTarifa, setTareaTarifa] = useState(0);
  const [tareaDescripcion, setTareaDescripcion] = useState('');
  const [tareaActivo, setTareaActivo] = useState(true);

  const [liquidando, setLiquidando] = useState<ResumenComision | null>(null);
  const [seleccionTrabajos, setSeleccionTrabajos] = useState<number[]>([]);
  const [observacionLiquidacion, setObservacionLiquidacion] = useState('');

  const [ajustando, setAjustando] = useState<ResumenComision | null>(null);
  const [tipoAjuste, setTipoAjuste] = useState<'ajuste_suma' | 'ajuste_resta'>('ajuste_suma');
  const [montoAjuste, setMontoAjuste] = useState(0);
  const [observacionAjuste, setObservacionAjuste] = useState('');

  async function cargarTodo(): Promise<void> {
    setCargando(true);
    setError(null);
    try {
      const [personalData, tareasData, resumenData, trabajosData, movimientosData] =
        await Promise.all([
          empleadosService.listarPersonal(),
          tareasService.listar({ incluirInactivos: true }),
          comisionesService.resumen(),
          comisionesService.listarTrabajos(),
          comisionesService.listarMovimientos(),
        ]);

      setPersonal(personalData);
      setTareas(tareasData);
      setResumen(resumenData);
      setTrabajos(trabajosData);
      setMovimientos(movimientosData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar la informacion');
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    void cargarTodo();
  }, []);

  function limpiarCuentaEmpleado(): void {
    setCuentaUsername('');
    setCuentaEmail('');
    setCuentaPassword('');
    setCuentaPasswordConfirm('');
    setMostrarCuentaPassword(false);
  }

  function abrirNuevoEmpleado(): void {
    setEmpleadoEditando(null);
    setEmpleadoNombre('');
    setEmpleadoTelefono('');
    setEmpleadoDocumento('');
    setEmpleadoCategoria(CategoriaProduccion.COSTURA);
    setEmpleadoActivo(true);
    limpiarCuentaEmpleado();
    setModalEmpleado(true);
  }

  function abrirEditarEmpleado(empleado: Empleado): void {
    setEmpleadoEditando(empleado);
    setEmpleadoNombre(empleado.nombre);
    setEmpleadoTelefono(empleado.telefono ?? '');
    setEmpleadoDocumento(empleado.numeroDocumento ?? '');
    setEmpleadoCategoria(empleado.categoria);
    setEmpleadoActivo(empleado.activo ?? true);
    limpiarCuentaEmpleado();
    setModalEmpleado(true);
  }

  async function guardarEmpleado(evento: FormEvent): Promise<void> {
    evento.preventDefault();
    setError(null);
    setMensaje(null);

    const nombre = empleadoNombre.trim();
    const telefono = empleadoTelefono.trim();
    const documento = empleadoDocumento.trim();
    const requiereCuenta = !empleadoEditando && requiereUsuario(empleadoCategoria);

    if (nombre.length < 3) {
      setError('El nombre del empleado debe tener al menos 3 caracteres.');
      return;
    }

    if (nombre.length > 150) {
      setError('El nombre del empleado no puede superar los 150 caracteres.');
      return;
    }

    if (telefono && telefono.length > 30) {
      setError('El telefono no puede superar los 30 caracteres.');
      return;
    }

    if (documento && documento.length > 20) {
      setError('El numero de documento no puede superar los 20 caracteres.');
      return;
    }

    if (requiereCuenta) {
      const username = cuentaUsername.trim();
      const email = cuentaEmail.trim();

      if (!/^[A-Za-z0-9._-]{3,50}$/.test(username)) {
        setError(
          'El usuario debe tener entre 3 y 50 caracteres y solo puede incluir letras, numeros, punto, guion o guion bajo.',
        );
        return;
      }

      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setError('El correo no tiene un formato valido.');
        return;
      }

      if (cuentaPassword.length < 8) {
        setError('La contrasena debe tener al menos 8 caracteres.');
        return;
      }

      if (cuentaPassword.length > 72) {
        setError('La contrasena no puede superar los 72 caracteres.');
        return;
      }

      if (!/[a-z]/.test(cuentaPassword)) {
        setError('La contrasena debe incluir al menos una letra minuscula.');
        return;
      }

      if (!/[A-Z]/.test(cuentaPassword)) {
        setError('La contrasena debe incluir al menos una letra mayuscula.');
        return;
      }

      if (!/[0-9]/.test(cuentaPassword)) {
        setError('La contrasena debe incluir al menos un numero.');
        return;
      }

      if (cuentaPassword !== cuentaPasswordConfirm) {
        setError('Las contrasenas no coinciden.');
        return;
      }
    }

    try {
      const payload: CrearEmpleadoPayload = {
        nombre,
        telefono: telefono || undefined,
        numeroDocumento: documento || undefined,
        categoria: empleadoCategoria,
        activo: empleadoActivo,
      };

      if (requiereCuenta) {
        payload.usuario = {
          username: cuentaUsername.trim(),
          email: cuentaEmail.trim() || undefined,
          password: cuentaPassword,
        };
      }

      if (empleadoEditando) {
        await empleadosService.actualizar(empleadoEditando.id, payload);
        setMensaje('Empleado actualizado correctamente');
      } else {
        await empleadosService.crear(payload);
        setMensaje(
          requiereCuenta
            ? 'Empleado y usuario registrados correctamente'
            : 'Empleado registrado correctamente',
        );
      }

      setModalEmpleado(false);
      await cargarTodo();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar el empleado');
    }
  }

  async function desactivarEmpleado(empleado: Empleado): Promise<void> {
    if (!window.confirm(`¿Desactivar a ${empleado.nombre}?`)) return;
    setError(null);
    setMensaje(null);

    try {
      await empleadosService.eliminar(empleado.id);
      setMensaje('Empleado desactivado');
      await cargarTodo();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al desactivar el empleado');
    }
  }

  function abrirNuevaTarea(): void {
    setTareaEditando(null);
    setTareaNombre('');
    setTareaCategoria(CategoriaTarea.SUBLIMADO);
    setTareaTarifa(0);
    setTareaDescripcion('');
    setTareaActivo(true);
    setModalTarea(true);
  }

  function abrirEditarTarea(tarea: Tarea): void {
    setTareaEditando(tarea);
    setTareaNombre(tarea.nombre);
    setTareaCategoria(tarea.categoria);
    setTareaTarifa(Number(tarea.tarifaUnitaria));
    setTareaDescripcion(tarea.descripcion ?? '');
    setTareaActivo(tarea.activo ?? true);
    setModalTarea(true);
  }

  async function guardarTarea(evento: FormEvent): Promise<void> {
    evento.preventDefault();
    setError(null);
    setMensaje(null);

    try {
      const payload = {
        nombre: tareaNombre.trim(),
        categoria: tareaCategoria,
        tarifaUnitaria: tareaTarifa,
        descripcion: tareaDescripcion.trim() || undefined,
        activo: tareaActivo,
      };

      if (tareaEditando) {
        await tareasService.actualizar(tareaEditando.id, payload);
        setMensaje('Tarea actualizada correctamente');
      } else {
        await tareasService.crear(payload);
        setMensaje('Tarea registrada correctamente');
      }

      setModalTarea(false);
      await cargarTodo();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar la tarea');
    }
  }

  async function desactivarTarea(tarea: Tarea): Promise<void> {
    if (!window.confirm(`¿Desactivar la tarea ${tarea.nombre}?`)) return;
    setError(null);
    setMensaje(null);

    try {
      await tareasService.eliminar(tarea.id);
      setMensaje('Tarea desactivada');
      await cargarTodo();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al desactivar la tarea');
    }
  }

  function abrirLiquidar(fila: ResumenComision): void {
    const pendientes = trabajos.filter(
      (trabajo) => !trabajo.liquidado && coincideTrabajador(trabajo, fila),
    );
    setLiquidando(fila);
    setSeleccionTrabajos(pendientes.map((trabajo) => trabajo.id));
    setObservacionLiquidacion('');
  }

  const trabajosPendientesLiquidacion = liquidando
    ? trabajos.filter(
        (trabajo) => !trabajo.liquidado && coincideTrabajador(trabajo, liquidando),
      )
    : [];

  const totalLiquidacion = trabajosPendientesLiquidacion
    .filter((trabajo) => seleccionTrabajos.includes(trabajo.id))
    .reduce((total, trabajo) => total + Number(trabajo.montoComision), 0);

  async function confirmarLiquidacion(evento: FormEvent): Promise<void> {
    evento.preventDefault();
    if (!liquidando || seleccionTrabajos.length === 0) return;

    setError(null);
    setMensaje(null);

    try {
      const resultado = await comisionesService.liquidar({
        ...(liquidando.tipo === 'empleado'
          ? { empleadoId: liquidando.id }
          : { usuarioId: liquidando.id }),
        registroTrabajoIds: seleccionTrabajos,
        observacion: observacionLiquidacion.trim() || undefined,
      });

      setLiquidando(null);
      setMensaje(
        `Liquidacion registrada: ${resultado.cantidadTrabajos} trabajo(s) por ${moneda(resultado.total)}`,
      );
      await cargarTodo();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al registrar la liquidacion');
    }
  }

  function abrirAjuste(fila: ResumenComision): void {
    setAjustando(fila);
    setTipoAjuste('ajuste_suma');
    setMontoAjuste(0);
    setObservacionAjuste('');
  }

  async function guardarAjuste(evento: FormEvent): Promise<void> {
    evento.preventDefault();
    if (!ajustando) return;

    setError(null);
    setMensaje(null);

    try {
      await comisionesService.ajuste({
        ...(ajustando.tipo === 'empleado'
          ? { empleadoId: ajustando.id }
          : { usuarioId: ajustando.id }),
        tipo: tipoAjuste,
        monto: montoAjuste,
        observacion: observacionAjuste.trim() || undefined,
      });

      setAjustando(null);
      setMensaje('Ajuste de comision registrado');
      await cargarTodo();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al registrar el ajuste');
    }
  }

  const empleadosActivos = personal.empleados.filter((empleado) => empleado.activo);
  const opcionesCategoriaEmpleado: CategoriaProduccion[] = empleadoEditando
    ? empleadoEditando.usuarioId
      ? CATEGORIAS_CON_USUARIO
      : [CategoriaProduccion.SUBLIMADO, CategoriaProduccion.COSTURA]
    : [
        CategoriaProduccion.SUBLIMADO,
        CategoriaProduccion.COSTURA,
        CategoriaProduccion.LOGISTICA,
        CategoriaProduccion.VENTAS_DELIVERY,
      ];
  const mostrarCuentaEmpleado =
    !empleadoEditando && requiereUsuario(empleadoCategoria);
  const fuerzaPassword = evaluarFuerzaPassword(cuentaPassword);
  const totalDevengado = resumen.reduce((total, fila) => total + fila.devengado, 0);
  const totalLiquidado = resumen.reduce((total, fila) => total + fila.liquidado, 0);
  const totalSaldo = resumen.reduce((total, fila) => total + fila.saldo, 0);
  const totalPendientes = resumen.reduce((total, fila) => total + fila.trabajosPendientes, 0);

  const columnasEmpleados: ColumnaTabla<Empleado>[] = [
    {
      encabezado: 'Empleado',
      render: (empleado) => (
        <div>
          <strong>{empleado.nombre}</strong>
          {empleado.telefono && <div className="text-muted small">{empleado.telefono}</div>}
        </div>
      ),
    },
    {
      encabezado: 'Categoria',
      render: (empleado) => (
        <span className="artemiz-badge artemiz-badge-proceso">
          {etiquetaCategoria(empleado.categoria)}
        </span>
      ),
    },
    {
      encabezado: 'Cuenta de acceso',
      render: (empleado) =>
        empleado.usuario ? (
          <div>
            <div>{empleado.usuario.username}</div>
            <div className="text-muted small">{empleado.usuario.rol}</div>
          </div>
        ) : (
          <span className="text-muted small">Sin usuario</span>
        ),
    },
    {
      encabezado: 'Estado',
      render: (empleado) => (
        <span
          className={`artemiz-badge ${empleado.activo ? 'artemiz-badge-listo' : 'artemiz-badge-pendiente'}`}
        >
          {empleado.activo ? 'Activo' : 'Inactivo'}
        </span>
      ),
    },
    {
      encabezado: 'Acciones',
      render: (empleado) => (
        <div className="d-flex flex-wrap gap-2">
          <button
            className="btn btn-sm btn-outline-secondary"
            onClick={() => abrirEditarEmpleado(empleado)}
          >
            Editar
          </button>
          {empleado.activo && (
            <button
              className="btn btn-sm btn-outline-danger"
              onClick={() => void desactivarEmpleado(empleado)}
            >
              Desactivar
            </button>
          )}
        </div>
      ),
    },
  ];

  const columnasUsuarios: ColumnaTabla<PersonalConsolidado['usuarios'][number]>[] = [
    { encabezado: 'Nombre', render: (fila) => <strong>{fila.nombre}</strong> },
    { encabezado: 'Usuario', render: (fila) => fila.username },
    {
      encabezado: 'Rol',
      render: (fila) => (
        <span className="artemiz-badge artemiz-badge-proceso">{fila.rol}</span>
      ),
    },
    {
      encabezado: 'Estado',
      render: (fila) => (
        <span className="artemiz-badge artemiz-badge-listo">
          {fila.activo ? 'Activo' : 'Inactivo'}
        </span>
      ),
    },
  ];

  const columnasTareas: ColumnaTabla<Tarea>[] = [
    {
      encabezado: 'Tarea',
      render: (tarea) => (
        <div>
          <strong>{tarea.nombre}</strong>
          {tarea.descripcion && <div className="text-muted small">{tarea.descripcion}</div>}
        </div>
      ),
    },
    {
      encabezado: 'Categoria',
      render: (tarea) => (
        <span className="artemiz-badge artemiz-badge-proceso">
          {etiquetaCategoria(tarea.categoria)}
        </span>
      ),
    },
    { encabezado: 'Tarifa unitaria', render: (tarea) => moneda(tarea.tarifaUnitaria) },
    {
      encabezado: 'Estado',
      render: (tarea) => (
        <span
          className={`artemiz-badge ${tarea.activo ? 'artemiz-badge-listo' : 'artemiz-badge-pendiente'}`}
        >
          {tarea.activo ? 'Activa' : 'Inactiva'}
        </span>
      ),
    },
    {
      encabezado: 'Acciones',
      render: (tarea) => (
        <div className="d-flex flex-wrap gap-2">
          <button
            className="btn btn-sm btn-outline-secondary"
            onClick={() => abrirEditarTarea(tarea)}
          >
            Editar
          </button>
          {tarea.activo && (
            <button
              className="btn btn-sm btn-outline-danger"
              onClick={() => void desactivarTarea(tarea)}
            >
              Desactivar
            </button>
          )}
        </div>
      ),
    },
  ];

  const columnasResumen: ColumnaTabla<ResumenComision>[] = [
    {
      encabezado: 'Trabajador',
      render: (fila) => (
        <div>
          <strong>{fila.nombre}</strong>
          <div className="text-muted small">
            {fila.tipo === 'empleado' ? 'Empleado de taller' : `Usuario ${fila.username ?? ''}`}
          </div>
        </div>
      ),
    },
    {
      encabezado: 'Categoria',
      render: (fila) =>
        fila.tipo === 'empleado' ? etiquetaCategoria(fila.categoria) : 'Ventas / Delivery',
    },
    { encabezado: 'Devengado', render: (fila) => moneda(fila.devengado) },
    { encabezado: 'Liquidado', render: (fila) => moneda(fila.liquidado) },
    {
      encabezado: 'Ajustes',
      render: (fila) => moneda(fila.ajusteSuma - fila.ajusteResta),
    },
    {
      encabezado: 'Saldo',
      render: (fila) => (
        <span
          className={`artemiz-badge ${fila.saldo > 0 ? 'artemiz-badge-urgente' : 'artemiz-badge-listo'}`}
        >
          {moneda(fila.saldo)}
        </span>
      ),
    },
    { encabezado: 'Pendientes', render: (fila) => fila.trabajosPendientes },
    {
      encabezado: 'Acciones',
      render: (fila) => (
        <div className="d-flex flex-wrap gap-2">
          <button
            className="btn btn-sm btn-outline-secondary"
            onClick={() => abrirLiquidar(fila)}
            disabled={fila.trabajosPendientes === 0 || !esAdministrador}
            title={
              esAdministrador
                ? 'Registrar pago de los trabajos pendientes'
                : 'Solo el administrador puede liquidar'
            }
          >
            Liquidar
          </button>
          <button
            className="btn btn-sm btn-outline-secondary"
            onClick={() => abrirAjuste(fila)}
            disabled={!esAdministrador}
            title={esAdministrador ? 'Registrar ajuste' : 'Solo el administrador puede ajustar'}
          >
            Ajuste
          </button>
        </div>
      ),
    },
  ];

  const columnasTrabajos: ColumnaTabla<RegistroTrabajo>[] = [
    { encabezado: 'Fecha', render: (trabajo) => fechaCorta(trabajo.fecha) },
    { encabezado: 'Trabajador', render: (trabajo) => nombreTrabajador(trabajo) },
    { encabezado: 'Tarea', render: (trabajo) => trabajo.tarea?.nombre ?? 'Sin tarea' },
    { encabezado: 'Origen', render: (trabajo) => origenTrabajo(trabajo) },
    { encabezado: 'Cantidad', render: (trabajo) => trabajo.cantidad },
    { encabezado: 'Comision', render: (trabajo) => moneda(trabajo.montoComision) },
    {
      encabezado: 'Estado',
      render: (trabajo) => (
        <span
          className={`artemiz-badge ${trabajo.liquidado ? 'artemiz-badge-listo' : 'artemiz-badge-pendiente'}`}
        >
          {trabajo.liquidado ? 'Liquidado' : 'Pendiente'}
        </span>
      ),
    },
  ];

  const columnasMovimientos: ColumnaTabla<Comision>[] = [
    { encabezado: 'Fecha', render: (comision) => fechaCorta(comision.fecha) },
    {
      encabezado: 'Trabajador',
      render: (comision) =>
        comision.empleado?.nombre ??
        comision.usuario?.nombreCompleto ??
        'Sin trabajador',
    },
    {
      encabezado: 'Tipo',
      render: (comision) => etiquetaMovimiento(comision.tipoMovimiento),
    },
    { encabezado: 'Monto', render: (comision) => moneda(comision.monto) },
    {
      encabezado: 'Observacion',
      render: (comision) => comision.observacion ?? 'Sin observacion',
    },
  ];

  return (
    <div className="container mt-4">
      <div className="artemiz-encabezado-pagina d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-3">
        <div>
          <h5 className="artemiz-titulo-seccion m-0">Personal, Tareas y Comisiones</h5>
          <p className="text-muted mb-0 small">
            Administra al personal de taller y ventas, define tarifas y controla los pagos.
          </p>
        </div>
        <button
          className="btn btn-outline-secondary"
          onClick={() => void cargarTodo()}
          disabled={cargando}
        >
          {cargando ? 'Actualizando...' : 'Actualizar datos'}
        </button>
      </div>

      {mensaje && <div className="artemiz-alerta-banner">{mensaje}</div>}
      {error && <div className="artemiz-alerta-banner">{error}</div>}

      <div className="artemiz-card mb-3">
        <div className="d-flex flex-wrap gap-2">
          {SECCIONES.map((opcion) => {
            const activa = seccion === opcion.id;
            return (
              <button
                key={opcion.id}
                type="button"
                className="btn fw-semibold"
                style={{
                  backgroundColor: activa ? 'var(--artemiz-rosa-medio)' : '#f6efef',
                  color: activa ? '#ffffff' : '#6b5b5b',
                  border: '1px solid transparent',
                  borderRadius: '999px',
                  padding: '0.5rem 1.1rem',
                }}
                onClick={() => setSeccion(opcion.id)}
              >
                {opcion.etiqueta}
              </button>
            );
          })}
        </div>
      </div>

      {seccion === 'personal' && (
        <>
          <div className="artemiz-kpi-grid">
            <div className="artemiz-kpi">
              <span className="artemiz-kpi-etiqueta">Empleados activos</span>
              <span className="artemiz-kpi-valor">{empleadosActivos.length}</span>
              <span className="artemiz-kpi-detalle">Personal activo registrado</span>
            </div>
            <div className="artemiz-kpi artemiz-kpi--suave">
              <span className="artemiz-kpi-etiqueta">Sublimado</span>
              <span className="artemiz-kpi-valor">
                {empleadosActivos.filter((e) => e.categoria === CategoriaProduccion.SUBLIMADO).length}
              </span>
              <span className="artemiz-kpi-detalle">Empleados de sublimado</span>
            </div>
            <div className="artemiz-kpi">
              <span className="artemiz-kpi-etiqueta">Costura</span>
              <span className="artemiz-kpi-valor">
                {empleadosActivos.filter((e) => e.categoria === CategoriaProduccion.COSTURA).length}
              </span>
              <span className="artemiz-kpi-detalle">Empleados de costura</span>
            </div>
            <div className="artemiz-kpi artemiz-kpi--suave">
              <span className="artemiz-kpi-etiqueta">Ventas / Delivery</span>
              <span className="artemiz-kpi-valor">
                {
                  empleadosActivos.filter((e) => requiereUsuario(e.categoria)).length
                }
              </span>
              <span className="artemiz-kpi-detalle">Empleados con cuenta de acceso</span>
            </div>
          </div>

          <div className="artemiz-card">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 mb-3">
              <div>
                <h6 className="artemiz-titulo-seccion mb-1">Empleados registrados</h6>
                <p className="text-muted small mb-0">
                  Personal de taller, logistica y ventas / delivery con su cuenta de acceso.
                </p>
              </div>
              <button
                className="button-53"
                style={{ width: 'auto', transform: 'rotate(0deg)', padding: '0.6rem 1.2rem' }}
                onClick={abrirNuevoEmpleado}
              >
                Nuevo empleado
              </button>
            </div>

            <Tabla
              columnas={columnasEmpleados}
              datos={personal.empleados}
              obtenerLlave={(empleado) => empleado.id}
              mensajeVacio="Todavia no hay empleados registrados"
            />
          </div>

          <div className="artemiz-card">
            <h6 className="artemiz-titulo-seccion mb-1">Usuarios de ventas / delivery</h6>
            <p className="text-muted small">
              Se administran desde el modulo de usuarios del sistema. Aqui se visualizan para sus
              liquidaciones.
            </p>
            <Tabla
              columnas={columnasUsuarios}
              datos={personal.usuarios}
              obtenerLlave={(fila) => fila.id}
              mensajeVacio="No hay usuarios activos de ventas / delivery"
            />
          </div>
        </>
      )}

      {seccion === 'tareas' && (
        <>
          <div className="artemiz-kpi-grid">
            <div className="artemiz-kpi">
              <span className="artemiz-kpi-etiqueta">Tareas registradas</span>
              <span className="artemiz-kpi-valor">{tareas.length}</span>
              <span className="artemiz-kpi-detalle">Incluye tareas inactivas</span>
            </div>
            <div className="artemiz-kpi artemiz-kpi--suave">
              <span className="artemiz-kpi-etiqueta">Sublimado</span>
              <span className="artemiz-kpi-valor">
                {tareas.filter((tarea) => tarea.categoria === CategoriaTarea.SUBLIMADO).length}
              </span>
              <span className="artemiz-kpi-detalle">Tarifas de sublimado</span>
            </div>
            <div className="artemiz-kpi">
              <span className="artemiz-kpi-etiqueta">Costura</span>
              <span className="artemiz-kpi-valor">
                {tareas.filter((tarea) => tarea.categoria === CategoriaTarea.COSTURA).length}
              </span>
              <span className="artemiz-kpi-detalle">Tarifas de costura</span>
            </div>
            <div className="artemiz-kpi artemiz-kpi--suave">
              <span className="artemiz-kpi-etiqueta">Delivery</span>
              <span className="artemiz-kpi-valor">
                {tareas.filter((tarea) => tarea.categoria === CategoriaTarea.DELIVERY).length}
              </span>
              <span className="artemiz-kpi-detalle">Tarifas de entrega</span>
            </div>
          </div>

          <div className="artemiz-card">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 mb-3">
              <div>
                <h6 className="artemiz-titulo-seccion mb-1">Tareas y tarifas unitarias</h6>
                <p className="text-muted small mb-0">
                  La tarifa unitaria se multiplica por la cantidad registrada.
                </p>
              </div>
              <button
                className="button-53"
                style={{ width: 'auto', transform: 'rotate(0deg)', padding: '0.6rem 1.2rem' }}
                onClick={abrirNuevaTarea}
              >
                Nueva tarea
              </button>
            </div>

            <Tabla
              columnas={columnasTareas}
              datos={tareas}
              obtenerLlave={(tarea) => tarea.id}
              mensajeVacio="No hay tareas registradas"
            />
          </div>
        </>
      )}

      {seccion === 'comisiones' && (
        <>
          <div className="artemiz-kpi-grid">
            <div className="artemiz-kpi">
              <span className="artemiz-kpi-etiqueta">Total devengado</span>
              <span className="artemiz-kpi-valor">{moneda(totalDevengado)}</span>
              <span className="artemiz-kpi-detalle">Trabajos y entregas registrados</span>
            </div>
            <div className="artemiz-kpi artemiz-kpi--suave">
              <span className="artemiz-kpi-etiqueta">Total liquidado</span>
              <span className="artemiz-kpi-valor">{moneda(totalLiquidado)}</span>
              <span className="artemiz-kpi-detalle">Pagos ya registrados</span>
            </div>
            <div className="artemiz-kpi">
              <span className="artemiz-kpi-etiqueta">Saldo por pagar</span>
              <span className="artemiz-kpi-valor">{moneda(totalSaldo)}</span>
              <span className="artemiz-kpi-detalle">Incluye ajustes</span>
            </div>
            <div className="artemiz-kpi artemiz-kpi--suave">
              <span className="artemiz-kpi-etiqueta">Trabajos pendientes</span>
              <span className="artemiz-kpi-valor">{totalPendientes}</span>
              <span className="artemiz-kpi-detalle">Sin liquidar</span>
            </div>
          </div>

          <div className="artemiz-card">
            <h6 className="artemiz-titulo-seccion mb-1">Acumulado por trabajador</h6>
            <p className="text-muted small">
              {esAdministrador
                ? 'Registra pagos o ajustes sobre el saldo de cada trabajador.'
                : 'Solo el administrador puede registrar liquidaciones y ajustes.'}
            </p>

            <Tabla
              columnas={columnasResumen}
              datos={resumen}
              obtenerLlave={(fila) => `${fila.tipo}-${fila.id}`}
              mensajeVacio="No hay trabajadores registrados"
            />
          </div>

          <div className="artemiz-card">
            <h6 className="artemiz-titulo-seccion mb-1">Detalle de trabajos y entregas</h6>
            <p className="text-muted small">
              Incluye produccion de taller, pedidos y comisiones automaticas por delivery.
            </p>

            <Tabla
              columnas={columnasTrabajos}
              datos={trabajos}
              obtenerLlave={(trabajo) => trabajo.id}
              mensajeVacio="No hay trabajos registrados"
            />
          </div>

          <div className="artemiz-card">
            <h6 className="artemiz-titulo-seccion mb-1">Movimientos de comisiones</h6>
            <p className="text-muted small">Liquidaciones y ajustes registrados.</p>

            <Tabla
              columnas={columnasMovimientos}
              datos={movimientos}
              obtenerLlave={(comision) => comision.id}
              mensajeVacio="No hay movimientos registrados"
            />
          </div>
        </>
      )}

      <Modal
        titulo={empleadoEditando ? 'Editar empleado' : 'Registrar empleado'}
        visible={modalEmpleado}
        onCerrar={() => setModalEmpleado(false)}
      >
        <form onSubmit={(evento) => void guardarEmpleado(evento)} noValidate>
          <label className="form-label fw-semibold">Nombre completo</label>
          <input
            className="artemiz-input"
            value={empleadoNombre}
            onChange={(evento) => setEmpleadoNombre(evento.target.value)}
            maxLength={150}
            required
          />

          <div className="row g-2">
            <div className="col-12 col-sm-6">
              <label className="form-label fw-semibold">Telefono</label>
              <input
                className="artemiz-input"
                value={empleadoTelefono}
                onChange={(evento) => setEmpleadoTelefono(evento.target.value)}
                maxLength={30}
              />
            </div>

            <div className="col-12 col-sm-6">
              <label className="form-label fw-semibold">Numero de documento</label>
              <input
                className="artemiz-input"
                value={empleadoDocumento}
                onChange={(evento) => setEmpleadoDocumento(evento.target.value)}
                maxLength={20}
              />
            </div>
          </div>

          <label className="form-label fw-semibold">Categoria</label>
          <select
            className="artemiz-select"
            value={empleadoCategoria}
            onChange={(evento) =>
              setEmpleadoCategoria(evento.target.value as CategoriaProduccion)
            }
          >
            {opcionesCategoriaEmpleado.map((categoria) => (
              <option key={categoria} value={categoria}>
                {etiquetaCategoria(categoria)}
              </option>
            ))}
          </select>

          {empleadoEditando?.usuario && (
            <div className="artemiz-alerta-banner">
              Usuario vinculado: <strong>{empleadoEditando.usuario.username}</strong>. La cuenta
              se administra desde este mismo registro.
            </div>
          )}

          {mostrarCuentaEmpleado && (
            <div className="artemiz-card" style={{ backgroundColor: '#faf7f8' }}>
              <h6 className="artemiz-titulo-seccion mb-1">Cuenta de acceso</h6>
              <p className="text-muted small">
                Los empleados de logistica y ventas / delivery requieren un usuario para ingresar
                al sistema.
              </p>

              <label className="form-label fw-semibold">Usuario</label>
              <input
                className="artemiz-input"
                value={cuentaUsername}
                onChange={(evento) => setCuentaUsername(evento.target.value)}
                maxLength={50}
                autoComplete="username"
                required
              />

              <label className="form-label fw-semibold">Correo electronico (opcional)</label>
              <input
                type="email"
                className="artemiz-input"
                value={cuentaEmail}
                onChange={(evento) => setCuentaEmail(evento.target.value)}
                maxLength={150}
                autoComplete="email"
              />

              <label className="form-label fw-semibold">Contrasena</label>
              <input
                type={mostrarCuentaPassword ? 'text' : 'password'}
                className="artemiz-input"
                value={cuentaPassword}
                onChange={(evento) => setCuentaPassword(evento.target.value)}
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                required
              />

              {cuentaPassword && (
                <div className="password-strength">
                  <div className="password-strength-barra">
                    <div
                      className={`password-strength-relleno password-strength-relleno--${fuerzaPassword.nivel}`}
                      style={{ width: `${fuerzaPassword.porcentaje}%` }}
                    />
                  </div>
                  <span
                    className={`password-strength-etiqueta password-strength-etiqueta--${fuerzaPassword.nivel}`}
                  >
                    Seguridad {fuerzaPassword.etiqueta}
                  </span>
                </div>
              )}

              <small className="text-muted d-block mb-3">
                Minimo 8 caracteres, con mayuscula, minuscula y numero.
              </small>

              <label className="form-label fw-semibold">Confirmar contrasena</label>
              <input
                type={mostrarCuentaPassword ? 'text' : 'password'}
                className="artemiz-input"
                value={cuentaPasswordConfirm}
                onChange={(evento) => setCuentaPasswordConfirm(evento.target.value)}
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                required
              />

              <div className="form-check mb-0">
                <input
                  className="form-check-input"
                  type="checkbox"
                  id="mostrarCuentaPassword"
                  checked={mostrarCuentaPassword}
                  onChange={(evento) => setMostrarCuentaPassword(evento.target.checked)}
                />
                <label className="form-check-label" htmlFor="mostrarCuentaPassword">
                  Mostrar contrasena
                </label>
              </div>
            </div>
          )}

          <div className="form-check mb-3">
            <input
              className="form-check-input"
              type="checkbox"
              id="empleadoActivo"
              checked={empleadoActivo}
              onChange={(evento) => setEmpleadoActivo(evento.target.checked)}
            />
            <label className="form-check-label fw-semibold" htmlFor="empleadoActivo">
              Empleado activo
            </label>
          </div>

          <button type="submit" className="button-53 w-100">
            Guardar empleado
          </button>
        </form>
      </Modal>

      <Modal
        titulo={tareaEditando ? 'Editar tarea' : 'Registrar tarea'}
        visible={modalTarea}
        onCerrar={() => setModalTarea(false)}
      >
        <form onSubmit={(evento) => void guardarTarea(evento)}>
          <label className="form-label fw-semibold">Nombre</label>
          <input
            className="artemiz-input"
            value={tareaNombre}
            onChange={(evento) => setTareaNombre(evento.target.value)}
            required
          />

          <label className="form-label fw-semibold">Categoria</label>
          <select
            className="artemiz-select"
            value={tareaCategoria}
            onChange={(evento) => setTareaCategoria(evento.target.value as CategoriaTarea)}
          >
            <option value={CategoriaTarea.SUBLIMADO}>Sublimado</option>
            <option value={CategoriaTarea.COSTURA}>Costura</option>
            <option value={CategoriaTarea.DELIVERY}>Delivery</option>
          </select>

          <label className="form-label fw-semibold">Tarifa unitaria (Bs.)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            className="artemiz-input"
            value={tareaTarifa}
            onChange={(evento) => setTareaTarifa(Number(evento.target.value))}
            required
          />

          <label className="form-label fw-semibold">Descripcion</label>
          <textarea
            className="artemiz-textarea"
            rows={2}
            value={tareaDescripcion}
            onChange={(evento) => setTareaDescripcion(evento.target.value)}
          />

          <div className="form-check mb-3">
            <input
              className="form-check-input"
              type="checkbox"
              id="tareaActivo"
              checked={tareaActivo}
              onChange={(evento) => setTareaActivo(evento.target.checked)}
            />
            <label className="form-check-label fw-semibold" htmlFor="tareaActivo">
              Tarea activa
            </label>
          </div>

          <button type="submit" className="button-53 w-100">
            Guardar tarea
          </button>
        </form>
      </Modal>

      <Modal
        titulo={`Liquidar comisiones de ${liquidando?.nombre ?? ''}`}
        visible={Boolean(liquidando)}
        onCerrar={() => setLiquidando(null)}
      >
        <form onSubmit={(evento) => void confirmarLiquidacion(evento)}>
          {trabajosPendientesLiquidacion.length === 0 ? (
            <div className="artemiz-alerta-banner">
              No hay trabajos pendientes de liquidar para este trabajador.
            </div>
          ) : (
            <>
              <p className="text-muted small">
                Selecciona los trabajos que se incluyen en esta liquidacion.
              </p>

              <div className="mb-3">
                {trabajosPendientesLiquidacion.map((trabajo) => (
                  <label
                    key={trabajo.id}
                    className="d-flex align-items-center justify-content-between gap-2 border-bottom py-2"
                  >
                    <span className="d-flex align-items-center gap-2">
                      <input
                        type="checkbox"
                        className="form-check-input mt-0"
                        checked={seleccionTrabajos.includes(trabajo.id)}
                        onChange={(evento) => {
                          setSeleccionTrabajos((actuales) =>
                            evento.target.checked
                              ? [...actuales, trabajo.id]
                              : actuales.filter((id) => id !== trabajo.id),
                          );
                        }}
                      />
                      <span>
                        <strong>{trabajo.tarea?.nombre ?? 'Tarea'}</strong>
                        <span className="text-muted small d-block">
                          {fechaCorta(trabajo.fecha)} - {origenTrabajo(trabajo)} -{' '}
                          {trabajo.cantidad} unidad(es)
                        </span>
                      </span>
                    </span>
                    <strong>{moneda(trabajo.montoComision)}</strong>
                  </label>
                ))}
              </div>

              <div className="artemiz-alerta-banner">
                <strong>Total seleccionado: {moneda(totalLiquidacion)}</strong>
              </div>

              <label className="form-label fw-semibold">Observacion</label>
              <textarea
                className="artemiz-textarea"
                rows={2}
                value={observacionLiquidacion}
                onChange={(evento) => setObservacionLiquidacion(evento.target.value)}
              />

              <button
                type="submit"
                className="button-53 w-100"
                disabled={seleccionTrabajos.length === 0}
              >
                Registrar liquidacion
              </button>
            </>
          )}
        </form>
      </Modal>

      <Modal
        titulo={`Ajuste de comision de ${ajustando?.nombre ?? ''}`}
        visible={Boolean(ajustando)}
        onCerrar={() => setAjustando(null)}
      >
        <form onSubmit={(evento) => void guardarAjuste(evento)}>
          <label className="form-label fw-semibold">Tipo de ajuste</label>
          <select
            className="artemiz-select"
            value={tipoAjuste}
            onChange={(evento) =>
              setTipoAjuste(evento.target.value as 'ajuste_suma' | 'ajuste_resta')
            }
          >
            <option value="ajuste_suma">Ajuste a favor (suma)</option>
            <option value="ajuste_resta">Ajuste en contra (resta)</option>
          </select>

          <label className="form-label fw-semibold">Monto (Bs.)</label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            className="artemiz-input"
            value={montoAjuste}
            onChange={(evento) => setMontoAjuste(Number(evento.target.value))}
            required
          />

          <label className="form-label fw-semibold">Observacion</label>
          <textarea
            className="artemiz-textarea"
            rows={2}
            value={observacionAjuste}
            onChange={(evento) => setObservacionAjuste(evento.target.value)}
          />

          <button type="submit" className="button-53 w-100">
            Registrar ajuste
          </button>
        </form>
      </Modal>
    </div>
  );
}
