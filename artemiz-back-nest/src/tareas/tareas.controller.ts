import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { TareasService } from './tareas.service';
import { CrearTareaDto } from './dto/crear-tarea.dto';
import { ActualizarTareaDto } from './dto/actualizar-tarea.dto';
import { ListarTareasDto } from './dto/listar-tareas.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { RolUsuario } from '../common/enums/rol.enum';

@Controller('tareas')
@Roles(RolUsuario.ADMINISTRADOR, RolUsuario.LOGISTICA)
export class TareasController {
  constructor(private readonly tareasService: TareasService) {}

  @Get()
  listar(@Query() dto: ListarTareasDto) {
    return this.tareasService.listar(dto);
  }

  @Get(':id')
  obtener(@Param('id', ParseIntPipe) id: number) {
    return this.tareasService.obtener(id);
  }

  @Post()
  crear(@Body() dto: CrearTareaDto) {
    return this.tareasService.crear(dto);
  }

  @Patch(':id')
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: ActualizarTareaDto) {
    return this.tareasService.actualizar(id, dto);
  }

  @Delete(':id')
  eliminar(@Param('id', ParseIntPipe) id: number) {
    return this.tareasService.eliminar(id);
  }
}
