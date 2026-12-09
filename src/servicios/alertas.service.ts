import { api, obtenerMensajeError } from './api';
import { type AlertaStock } from '../types';

export const alertasService = {
  async listar(soloNoLeidas = false): Promise<AlertaStock[]> {
    try {
      const { data } = await api.get<AlertaStock[]>('/alertas', {
        params: soloNoLeidas ? { soloNoLeidas: 'true' } : undefined,
      });
      return data;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al listar las alertas'));
    }
  },

  async contarNoLeidas(): Promise<number> {
    try {
      const { data } = await api.get<{ total: number }>('/alertas/no-leidas/count');
      return data.total;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al contar las alertas'));
    }
  },

  async marcarLeida(id: number): Promise<AlertaStock> {
    try {
      const { data } = await api.patch<AlertaStock>(`/alertas/${id}/leida`);
      return data;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al marcar la alerta'));
    }
  },

  async marcarAtendida(id: number): Promise<AlertaStock> {
    try {
      const { data } = await api.patch<AlertaStock>(`/alertas/${id}/atendida`);
      return data;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al atender la alerta'));
    }
  },
};
