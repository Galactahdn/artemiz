import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { RegistroTrabajoService } from './registro-trabajo.service';
import { RegistrarTrabajoDto } from './dto/registrar-trabajo.dto';
import { ListarRegistroTrabajoDto } from './dto/listar-registro-trabajo.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { RolUsuario } from '../common/enums/rol.enum';

@Controller('registro-trabajo')
@Roles(RolUsuario.ADMINISTRADOR, RolUsuario.LOGISTICA)
export class RegistroTrabajoController {
  constructor(private readonly registroTrabajoService: RegistroTrabajoService) {}

  @Get()
  listar(@Query() dto: ListarRegistroTrabajoDto) {
    return this.registroTrabajoService.listar(dto);
  }

  @Post()
  registrar(@Body() dto: RegistrarTrabajoDto) {
    return this.registroTrabajoService.registrar(dto);
  }
}
