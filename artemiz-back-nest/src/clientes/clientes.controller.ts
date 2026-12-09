import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ClientesService } from './clientes.service';
import { CrearClienteDto } from './dto/crear-cliente.dto';
import { ActualizarClienteDto } from './dto/actualizar-cliente.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { RolUsuario } from '../common/enums/rol.enum';

@Controller('clientes')
export class ClientesController {
  constructor(private readonly clientesService: ClientesService) {}

  @Get()
  @Roles(RolUsuario.ADMINISTRADOR, RolUsuario.VENTAS_DELIVERY, RolUsuario.LOGISTICA)
  listar() {
    return this.clientesService.listar();
  }

  @Get(':id')
  @Roles(RolUsuario.ADMINISTRADOR, RolUsuario.VENTAS_DELIVERY, RolUsuario.LOGISTICA)
  obtener(@Param('id', ParseIntPipe) id: number) {
    return this.clientesService.obtener(id);
  }

  @Post()
  @Roles(RolUsuario.ADMINISTRADOR, RolUsuario.VENTAS_DELIVERY)
  crear(@Body() dto: CrearClienteDto) {
    return this.clientesService.crear(dto);
  }

  @Patch(':id')
  @Roles(RolUsuario.ADMINISTRADOR, RolUsuario.VENTAS_DELIVERY)
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: ActualizarClienteDto) {
    return this.clientesService.actualizar(id, dto);
  }

  @Delete(':id')
  @Roles(RolUsuario.ADMINISTRADOR, RolUsuario.VENTAS_DELIVERY)
  eliminar(@Param('id', ParseIntPipe) id: number) {
    return this.clientesService.eliminar(id);
  }
}
