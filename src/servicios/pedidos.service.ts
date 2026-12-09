import { api, obtenerMensajeError } from './api';
import { type EstadoPedido, type Pedido } from '../types';

export interface CrearPedidoPayload {
  clienteId?: number;
  clienteNuevo?: {
    nombre: string;
    telefono?: string;
    direccion?: string;
  };
  fechaEntregaEstimada?: string;
  ubicacionEntrega?: string;
  direccionEntrega?: string;
  comisionEntrega?: number;
  deliveryEspecial?: boolean;
  items: Array<{ productoId: number; cantidad: number }>;
}

export interface RegistrarAvancePayload {
  empleadoId?: number;
  usuarioId?: number;
  tareaId?: number;
  observaciones?: string;
}

export interface FiltrosPedido {
  estado?: EstadoPedido;
  desde?: string;
  hasta?: string;
  buscar?: string;
}

export const pedidosService = {
  async listar(filtros: FiltrosPedido = {}): Promise<Pedido[]> {
    try {
      const { data } = await api.get<Pedido[]>('/pedidos', { params: filtros });
      return data;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al listar pedidos'));
    }
  },

  async obtener(id: number): Promise<Pedido> {
    try {
      const { data } = await api.get<Pedido>(`/pedidos/${id}`);
      return data;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al obtener el pedido'));
    }
  },

  async crear(payload: CrearPedidoPayload): Promise<Pedido> {
    try {
      const { data } = await api.post<Pedido>('/pedidos', payload);
      return data;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al crear el pedido'));
    }
  },

  async actualizarEstado(
    id: number,
    estado: EstadoPedido,
    datos: RegistrarAvancePayload = {},
  ): Promise<Pedido> {
    try {
      const { data } = await api.patch<Pedido>(`/pedidos/${id}/estado`, {
        estado,
        ...datos,
      });
      return data;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al cambiar el estado del pedido'));
    }
  },

  async listarEntregas(): Promise<Pedido[]> {
    try {
      const { data } = await api.get<Pedido[]>('/pedidos/entregas');
      return data;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al listar las entregas'));
    }
  },

  async listarHistorial(filtros: FiltrosPedido = {}): Promise<Pedido[]> {
    try {
      const { data } = await api.get<Pedido[]>('/pedidos/historial', { params: filtros });
      return data;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al listar el historial'));
    }
  },

  async eliminar(id: number): Promise<void> {
    try {
      await api.delete(`/pedidos/${id}`);
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al eliminar el pedido'));
    }
  },
};
