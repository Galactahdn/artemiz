import { api, obtenerMensajeError } from './api';
import {
  type Comision,
  type RegistroTrabajo,
  type ResumenComision,
  type TipoMovimientoComision,
} from '../types';

export interface FiltrosComision {
  empleadoId?: number;
  usuarioId?: number;
  desde?: string;
  hasta?: string;
}

export interface LiquidarComisionPayload extends FiltrosComision {
  registroTrabajoIds?: number[];
  observacion?: string;
}

export interface AjusteComisionPayload {
  empleadoId?: number;
  usuarioId?: number;
  tipo: Exclude<TipoMovimientoComision, 'liquidacion'>;
  monto: number;
  observacion?: string;
}

export interface ResultadoLiquidacion {
  empleadoId: number | null;
  usuarioId: number | null;
  cantidadTrabajos: number;
  total: number;
  movimientos: Comision[];
}

export const comisionesService = {
  async resumen(filtros: FiltrosComision = {}): Promise<ResumenComision[]> {
    try {
      const { data } = await api.get<ResumenComision[]>('/comisiones/resumen', {
        params: filtros,
      });
      return data;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al consultar las comisiones'));
    }
  },

  async listarTrabajos(filtros: FiltrosComision = {}): Promise<RegistroTrabajo[]> {
    try {
      const { data } = await api.get<RegistroTrabajo[]>('/comisiones/trabajos', {
        params: filtros,
      });
      return data;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al listar los trabajos'));
    }
  },

  async listarMovimientos(filtros: FiltrosComision = {}): Promise<Comision[]> {
    try {
      const { data } = await api.get<Comision[]>('/comisiones/movimientos', {
        params: filtros,
      });
      return data;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al listar los movimientos'));
    }
  },

  async liquidar(payload: LiquidarComisionPayload): Promise<ResultadoLiquidacion> {
    try {
      const { data } = await api.post<ResultadoLiquidacion>('/comisiones/liquidar', payload);
      return data;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al registrar la liquidacion'));
    }
  },

  async ajuste(payload: AjusteComisionPayload): Promise<Comision> {
    try {
      const { data } = await api.post<Comision>('/comisiones/ajustes', payload);
      return data;
    } catch (error) {
      throw new Error(obtenerMensajeError(error, 'Error al registrar el ajuste'));
    }
  },
};
