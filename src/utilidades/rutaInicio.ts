import { RolUsuario } from '../types';

export function rutaInicioPorRol(rol: RolUsuario): string {
  if (rol === RolUsuario.LOGISTICA) {
    return '/produccion';
  }
  return '/pedidos';
}
