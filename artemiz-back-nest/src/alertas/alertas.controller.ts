import { Controller, Get, Param, ParseIntPipe, Patch, Query } from '@nestjs/common';
import { AlertasService } from './alertas.service';
import { RolUsuario } from '../common/enums/rol.enum';
import { Roles } from '../common/decorators/roles.decorator';

@Controller('alertas')
@Roles(RolUsuario.ADMINISTRADOR, RolUsuario.LOGISTICA)
export class AlertasController {
  constructor(private readonly alertasService: AlertasService) {}

  @Get()
  listar(@Query('soloNoLeidas') soloNoLeidas?: string) {
    return this.alertasService.listar(soloNoLeidas === 'true');
  }

  @Get('no-leidas/count')
  contarNoLeidas() {
    return this.alertasService.contarNoLeidas();
  }

  @Patch(':id/leida')
  marcarLeida(@Param('id', ParseIntPipe) id: number) {
    return this.alertasService.marcarLeida(id);
  }

  @Patch(':id/atendida')
  marcarAtendida(@Param('id', ParseIntPipe) id: number) {
    return this.alertasService.marcarAtendida(id);
  }
}
