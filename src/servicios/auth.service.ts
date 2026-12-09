import { api } from './api';

export interface EnviarCodigoRecuperacionPayload {
  identifier: string;
}

export interface VerificarCodigoRecuperacionPayload {
  identifier: string;
  code: string;
}

export interface RestablecerPasswordPayload {
  identifier: string;
  code: string;
  newPassword: string;
}

export interface MensajeRespuesta {
  message: string;
}

export interface VerificacionCodigoRespuesta {
  valid: boolean;
  message: string;
}

export const authService = {
  async registrarSalida(): Promise<void> {
    try {
      await api.post('/auth/logout');
    } catch {
      return;
    }
  },

  async enviarCodigoRecuperacion(
    payload: EnviarCodigoRecuperacionPayload,
  ): Promise<MensajeRespuesta> {
    const { data } = await api.post<MensajeRespuesta>('/auth/send-recovery-code', payload);
    return data;
  },

  async verificarCodigoRecuperacion(
    payload: VerificarCodigoRecuperacionPayload,
  ): Promise<VerificacionCodigoRespuesta> {
    const { data } = await api.post<VerificacionCodigoRespuesta>('/auth/verify-code', payload);
    return data;
  },

  async restablecerPassword(payload: RestablecerPasswordPayload): Promise<MensajeRespuesta> {
    const { data } = await api.post<MensajeRespuesta>('/auth/reset-password', payload);
    return data;
  },
};
