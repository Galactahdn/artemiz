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
import { EmpleadosService } from './empleados.service';
import { CrearEmpleadoDto } from './dto/crear-empleado.dto';
import { ActualizarEmpleadoDto } from './dto/actualizar-empleado.dto';
import { ListarEmpleadosDto } from './dto/listar-empleados.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { RolUsuario } from '../common/enums/rol.enum';

@Controller('empleados')
@Roles(RolUsuario.ADMINISTRADOR, RolUsuario.LOGISTICA)
export class EmpleadosController {
  constructor(private readonly empleadosService: EmpleadosService) {}

  @Get()
  listar(@Query() dto: ListarEmpleadosDto) {
    return this.empleadosService.listar(dto);
  }

  @Get('personal')
  listarPersonal() {
    return this.empleadosService.listarPersonal();
  }

  @Get(':id')
  obtener(@Param('id', ParseIntPipe) id: number) {
    return this.empleadosService.obtener(id);
  }

  @Post()
  crear(@Body() dto: CrearEmpleadoDto) {
    return this.empleadosService.crear(dto);
  }

  @Patch(':id')
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: ActualizarEmpleadoDto) {
    return this.empleadosService.actualizar(id, dto);
  }

  @Delete(':id')
  eliminar(@Param('id', ParseIntPipe) id: number) {
    return this.empleadosService.eliminar(id);
  }
}
