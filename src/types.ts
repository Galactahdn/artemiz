//src/types.ts

export const RolUsuario = {
  ADMINISTRADOR: 'administrador',
  VENTAS_DELIVERY: 'ventas_delivery',
  LOGISTICA: 'logistica',
} as const;
export type RolUsuario = typeof RolUsuario[keyof typeof RolUsuario];

export const EstadoPedido = {
  PENDIENTE: 'Pendiente',
  DISENO: 'Diseno',
  SUBLIMADO: 'Sublimado',
  COSTURA: 'Costura',
  LISTO_PARA_ENTREGA: 'Listo_para_entrega',
  ENTREGADO: 'Entregado',
} as const;
export type EstadoPedido = typeof EstadoPedido[keyof typeof EstadoPedido];

export const FLUJO_ESTADOS_PEDIDO: EstadoPedido[] = [
  EstadoPedido.PENDIENTE,
  EstadoPedido.DISENO,
  EstadoPedido.SUBLIMADO,
  EstadoPedido.COSTURA,
  EstadoPedido.LISTO_PARA_ENTREGA,
  EstadoPedido.ENTREGADO,
];

export const CategoriaProduccion = {
  COSTURA: 'costura',
  SUBLIMADO: 'sublimado',
  LOGISTICA: 'logistica',
  VENTAS_DELIVERY: 'ventas_delivery',
} as const;
export type CategoriaProduccion = typeof CategoriaProduccion[keyof typeof CategoriaProduccion];

export const CategoriaTarea = {
  COSTURA: 'costura',
  SUBLIMADO: 'sublimado',
  DELIVERY: 'delivery',
} as const;
export type CategoriaTarea = typeof CategoriaTarea[keyof typeof CategoriaTarea];

export const UbicacionEntrega = {
  CORREOS: 'Correos',
  VITA: 'Vita',
  PAQUETERIA: 'Paqueteria',
  DELIVERY: 'Delivery',
} as const;
export type UbicacionEntrega = typeof UbicacionEntrega[keyof typeof UbicacionEntrega];

export const TipoMovimientoComision = {
  LIQUIDACION: 'liquidacion',
  AJUSTE_SUMA: 'ajuste_suma',
  AJUSTE_RESTA: 'ajuste_resta',
} as const;
export type TipoMovimientoComision =
  typeof TipoMovimientoComision[keyof typeof TipoMovimientoComision];

export interface UsuarioSesion {
  id: number;
  nombre: string;
  username?: string;
  rol: RolUsuario;
}

export interface Cliente {
  id: number;
  nombre: string;
  telefono?: string | null;
  email?: string | null;
  direccion?: string | null;
  activo?: boolean;
  creadoEn?: string;
}

export interface Material {
  id: number;
  nombre: string;
  tipo?: string | null;
  unidadMedida: string;
  costoUnitario: number | string;
  stockMinimo: number | string;
  activo?: boolean;
  creadoEn?: string;
}

export interface StockProducto {
  id?: number;
  productoId?: number;
  cantidadBase: number | string;
  cantidadLista: number | string;
  actualizadoEn?: string;
}

export interface Producto {
  id: number;
  nombre: string;
  tipo?: string | null;
  descripcion?: string | null;
  precioVenta: number | string;
  precioDocena?: number | string;
  stockMinimo: number | string;
  activo: boolean;
  imagenUrl?: string | null;
  creadoEn?: string;
  stock?: StockProducto;
}

export interface DetallePedido {
  id: number;
  pedidoId?: number;
  productoId: number;
  producto?: Producto;
  cantidad: number;
  precioUnitario: number | string;
}

export interface Pedido {
  id: number;
  clienteId: number;
  cliente: Cliente;
  usuarioId?: number | null;
  estado: EstadoPedido;
  fechaPedido: string;
  fechaEntregaEstimada?: string | null;
  ubicacionEntrega?: string | null;
  direccionEntrega?: string | null;
  comisionEntrega?: number | string;
  deliveryEspecial: boolean;
  total: number | string;
  activo?: boolean;
  fechaSublimado?: string | null;
  fechaListoEntrega?: string | null;
  fechaEntregado?: string | null;
  detalles: DetallePedido[];
}

export interface Tarea {
  id: number;
  nombre: string;
  categoria: CategoriaTarea;
  tarifaUnitaria: number | string;
  descripcion?: string | null;
  activo?: boolean;
}

export interface UsuarioVinculado {
  id: number;
  nombreCompleto: string;
  username: string;
  email?: string | null;
  rol: RolUsuario;
  activo: boolean;
}

export interface Empleado {
  id: number;
  nombre: string;
  telefono?: string | null;
  numeroDocumento?: string | null;
  categoria: CategoriaProduccion;
  usuarioId?: number | null;
  usuario?: UsuarioVinculado | null;
  activo?: boolean;
}

export interface UsuarioPersonal {
  id: number;
  nombre: string;
  username: string;
  rol: RolUsuario;
  activo: boolean;
}

export interface PersonalConsolidado {
  empleados: Empleado[];
  usuarios: UsuarioPersonal[];
}

export interface RegistroTrabajo {
  id: number;
  empleadoId: number | null;
  empleado?: Empleado | null;
  usuarioId: number | null;
  usuario?: {
    id: number;
    nombreCompleto: string;
    username: string;
    rol: RolUsuario;
  } | null;
  tareaId: number;
  tarea?: Tarea;
  pedidoId: number | null;
  pedido?: Pedido | null;
  productoId: number | null;
  producto?: Producto | null;
  cantidad: number;
  montoComision: number | string;
  fecha: string;
  observaciones?: string | null;
  activo?: boolean;
  liquidado?: boolean;
}

export interface Comision {
  id: number;
  empleadoId: number | null;
  empleado?: Empleado | null;
  usuarioId: number | null;
  usuario?: {
    id: number;
    nombreCompleto: string;
    username: string;
    rol: RolUsuario;
  } | null;
  registroTrabajoId: number | null;
  registroTrabajo?: RegistroTrabajo | null;
  tipoMovimiento: TipoMovimientoComision;
  monto: number | string;
  observacion?: string | null;
  creadoPor?: number | null;
  fecha: string;
  activo?: boolean;
}

export interface ResumenComision {
  tipo: 'empleado' | 'usuario';
  id: number;
  nombre: string;
  categoria: CategoriaProduccion | null;
  rol: RolUsuario | null;
  username: string | null;
  activo: boolean;
  devengado: number;
  liquidado: number;
  ajusteSuma: number;
  ajusteResta: number;
  saldo: number;
  trabajosPendientes: number;
}

export type TipoAlerta = 'material' | 'producto' | 'pedido';

export interface AlertaStock {
  id: number;
  tipo: TipoAlerta;
  referenciaId: number;
  mensaje: string;
  leida: boolean;
  atendida: boolean;
  creadoEn: string;
}
