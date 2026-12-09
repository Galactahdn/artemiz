import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ComisionesService } from './comisiones.service';
import { FiltrosComisionDto } from './dto/filtros-comision.dto';
import { LiquidarComisionDto } from './dto/liquidar-comision.dto';
import { AjusteComisionDto } from './dto/ajuste-comision.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { RolUsuario } from '../common/enums/rol.enum';
import {
  UsuarioActual,
  UsuarioAutenticado,
} from '../common/decorators/usuario-actual.decorator';

@Controller('comisiones')
@Roles(RolUsuario.ADMINISTRADOR, RolUsuario.LOGISTICA)
export class ComisionesController {
  constructor(private readonly comisionesService: ComisionesService) {}

  @Get('resumen')
  resumen(@Query() filtros: FiltrosComisionDto) {
    return this.comisionesService.resumen(filtros);
  }

  @Get('trabajos')
  listarTrabajos(@Query() filtros: FiltrosComisionDto) {
    return this.comisionesService.listarTrabajos(filtros);
  }

  @Get('movimientos')
  listarMovimientos(@Query() filtros: FiltrosComisionDto) {
    return this.comisionesService.listarMovimientos(filtros);
  }

  @Post('liquidar')
  @Roles(RolUsuario.ADMINISTRADOR)
  liquidar(@Body() dto: LiquidarComisionDto, @UsuarioActual() usuario: UsuarioAutenticado) {
    return this.comisionesService.liquidar(dto, usuario.id);
  }

  @Post('ajustes')
  @Roles(RolUsuario.ADMINISTRADOR)
  ajuste(@Body() dto: AjusteComisionDto, @UsuarioActual() usuario: UsuarioAutenticado) {
    return this.comisionesService.ajuste(dto, usuario.id);
  }
}
