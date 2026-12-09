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
import { PedidosService } from './pedidos.service';
import { CreatePedidoDto } from './dto/create-pedido';
import { UpdateEstadoPedidoDto } from './dto/update-estado-pedido.dto';
import { ListarPedidosDto } from './dto/listar-pedidos.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { RolUsuario } from '../common/enums/rol.enum';
import {
  UsuarioActual,
  UsuarioAutenticado,
} from '../common/decorators/usuario-actual.decorator';

@Controller('pedidos')
export class PedidosController {
  constructor(private readonly pedidosService: PedidosService) {}

  @Post()
  @Roles(RolUsuario.ADMINISTRADOR, RolUsuario.VENTAS_DELIVERY)
  crear(@Body() dto: CreatePedidoDto, @UsuarioActual() usuario: UsuarioAutenticado) {
    return this.pedidosService.crear(dto, usuario.id);
  }

  @Get()
  @Roles(RolUsuario.ADMINISTRADOR, RolUsuario.VENTAS_DELIVERY, RolUsuario.LOGISTICA)
  listar(@Query() dto: ListarPedidosDto) {
    return this.pedidosService.listar(dto);
  }

  @Get('entregas')
  @Roles(RolUsuario.ADMINISTRADOR, RolUsuario.VENTAS_DELIVERY)
  listarEntregas() {
    return this.pedidosService.listarEntregas();
  }

  @Get('historial')
  @Roles(RolUsuario.ADMINISTRADOR, RolUsuario.VENTAS_DELIVERY)
  listarHistorial(@Query() dto: ListarPedidosDto) {
    return this.pedidosService.listarHistorial(dto);
  }

  @Get(':id')
  @Roles(RolUsuario.ADMINISTRADOR, RolUsuario.VENTAS_DELIVERY, RolUsuario.LOGISTICA)
  obtener(@Param('id', ParseIntPipe) id: number) {
    return this.pedidosService.obtener(id);
  }

  @Patch(':id/estado')
  @Roles(RolUsuario.ADMINISTRADOR, RolUsuario.VENTAS_DELIVERY, RolUsuario.LOGISTICA)
  actualizarEstado(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateEstadoPedidoDto,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ) {
    return this.pedidosService.actualizarEstado(id, dto, usuario);
  }

  @Delete(':id')
  @Roles(RolUsuario.ADMINISTRADOR, RolUsuario.VENTAS_DELIVERY)
  eliminar(@Param('id', ParseIntPipe) id: number) {
    return this.pedidosService.eliminar(id);
  }
}
