import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { RolUsuario } from '../enums/rol.enum';

export interface UsuarioAutenticado {
  id: number;
  username: string;
  rol: RolUsuario;
}

export const UsuarioActual = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): UsuarioAutenticado => {
    const request = ctx.switchToHttp().getRequest();
    return request.user as UsuarioAutenticado;
  },
);
