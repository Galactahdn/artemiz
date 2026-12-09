import { api, obtenerMensajeError } from './api';
import { type CategoriaProduccion, type Empleado, type PersonalConsolidado } from '../types';

export interface CrearUsuarioEmpleadoPayload {
  username: string;
  email?: string;
  password: string;
}

export interface CrearEmpleadoPayload {
  nombre: string;
  telefono?: string;
  numeroDocumento?: string;
  categoria: CategoriaProduccion;
  usuario?: CrearUsuarioEmpleadoPayload;
  activo?: boolean;
}

export const empleadosService = {
  async listar(params: { categoria?: CategoriaProduccion; incluirInactivos?: boolean } = {}) {
    try {
      const { data } = await api.get<Empleado[]>('/empleados', { params });
      return data;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al listar empleados'));
    }
  },

  async listarPersonal(): Promise<PersonalConsolidado> {
    try {
      const { data } = await api.get<PersonalConsolidado>('/empleados/personal');
      return data;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al listar el personal'));
    }
  },

  async crear(payload: CrearEmpleadoPayload): Promise<Empleado> {
    try {
      const { data } = await api.post<Empleado>('/empleados', payload);
      return data;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al crear el empleado'));
    }
  },

  async actualizar(
    id: number,
    payload: Partial<CrearEmpleadoPayload>,
  ): Promise<Empleado> {
    try {
      const { data } = await api.patch<Empleado>(`/empleados/${id}`, payload);
      return data;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al actualizar el empleado'));
    }
  },

  async eliminar(id: number): Promise<void> {
    try {
      await api.delete(`/empleados/${id}`);
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al desactivar el empleado'));
    }
  },
};
