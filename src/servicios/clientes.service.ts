import { api, obtenerMensajeError } from './api';
import { type Cliente } from '../types';

export const clientesService = {
  async listar(): Promise<Cliente[]> {
    try {
      const { data } = await api.get<Cliente[]>('/clientes');
      return data;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al listar clientes'));
    }
  },

  async crear(payload: {
    nombre: string;
    telefono?: string;
    email?: string;
    direccion?: string;
  }): Promise<Cliente> {
    try {
      const { data } = await api.post<Cliente>('/clientes', payload);
      return data;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al crear cliente'));
    }
  },

  async actualizar(
    id: number,
    payload: { nombre?: string; telefono?: string; email?: string; direccion?: string },
  ): Promise<Cliente> {
    try {
      const { data } = await api.patch<Cliente>(`/clientes/${id}`, payload);
      return data;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al actualizar cliente'));
    }
  },

  async eliminar(id: number): Promise<void> {
    try {
      await api.delete(`/clientes/${id}`);
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al eliminar cliente'));
    }
  },
};
