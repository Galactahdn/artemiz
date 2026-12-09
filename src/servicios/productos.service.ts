import { api, obtenerMensajeError } from './api';
import { type Producto } from '../types';

interface CrearProductoPayload {
  nombre: string;
  tipo?: string;
  descripcion?: string;
  precioVenta: number;
  precioDocena?: number;
  stockMinimo: number;
  stockInicial: number;
  stockListoInicial?: number;
  empleadoId?: number;
  tareaId?: number;
}

export interface ProduccionPayload {
  empleadoId?: number;
  tareaId?: number;
}

export const productosService = {
  async listar(): Promise<Producto[]> {
    try {
      const { data } = await api.get<Producto[]>('/productos');
      return data;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al listar productos'));
    }
  },

  async crear(payload: CrearProductoPayload): Promise<Producto> {
    try {
      const { data } = await api.post<Producto>('/productos', payload);
      return data;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al crear producto'));
    }
  },

  async agregarExistencias(
    id: number,
    cantidad: number,
    datos: ProduccionPayload = {},
  ): Promise<Producto> {
    try {
      const { data } = await api.post<Producto>(`/productos/${id}/existencias`, {
        cantidad,
        ...datos,
      });
      return data;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al agregar existencias'));
    }
  },

  async actualizarStock(
    id: number,
    payload: {
      cantidadBase?: number;
      cantidadLista?: number;
      empleadoId?: number;
      tareaId?: number;
    },
  ): Promise<Producto> {
    try {
      const { data } = await api.patch<Producto>(`/productos/${id}/stock`, payload);
      return data;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al actualizar el stock'));
    }
  },

  async actualizarPrecio(
    id: number,
    payload: { precioVenta: number; precioDocena?: number },
  ): Promise<Producto> {
    try {
      const { data } = await api.patch<Producto>(`/productos/${id}`, payload);
      return data;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al actualizar precio'));
    }
  },

  async eliminar(id: number): Promise<void> {
    try {
      await api.delete(`/productos/${id}`);
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al eliminar producto'));
    }
  },
};
