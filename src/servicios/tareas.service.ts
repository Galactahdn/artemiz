import { api, obtenerMensajeError } from './api';
import { type CategoriaTarea, type Tarea } from '../types';

export interface CrearTareaPayload {
  nombre: string;
  categoria: CategoriaTarea;
  tarifaUnitaria: number;
  descripcion?: string;
  activo?: boolean;
}

export const tareasService = {
  async listar(params: { categoria?: CategoriaTarea; incluirInactivos?: boolean } = {}) {
    try {
      const { data } = await api.get<Tarea[]>('/tareas', { params });
      return data;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al listar tareas'));
    }
  },

  async crear(payload: CrearTareaPayload): Promise<Tarea> {
    try {
      const { data } = await api.post<Tarea>('/tareas', payload);
      return data;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al crear la tarea'));
    }
  },

  async actualizar(id: number, payload: Partial<CrearTareaPayload>): Promise<Tarea> {
    try {
      const { data } = await api.patch<Tarea>(`/tareas/${id}`, payload);
      return data;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al actualizar la tarea'));
    }
  },

  async eliminar(id: number): Promise<void> {
    try {
      await api.delete(`/tareas/${id}`);
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al desactivar la tarea'));
    }
  },
};
