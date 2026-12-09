import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ProductosService } from './productos.service';
import { CrearProductoDto } from './dto/crear-producto';
import { ActualizarProductoDto } from './dto/actualizar-producto';
import { AgregarExistenciasDto } from './dto/agregar-existencias';
import { ActualizarStockDto } from './dto/actualizar-stock.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { RolUsuario } from '../common/enums/rol.enum';

@Controller('productos')
export class ProductosController {
  constructor(private readonly productosService: ProductosService) {}

  @Get()
  @Roles(RolUsuario.ADMINISTRADOR, RolUsuario.VENTAS_DELIVERY, RolUsuario.LOGISTICA)
  listar() {
    return this.productosService.listar();
  }

  @Get(':id')
  @Roles(RolUsuario.ADMINISTRADOR, RolUsuario.VENTAS_DELIVERY, RolUsuario.LOGISTICA)
  obtener(@Param('id', ParseIntPipe) id: number) {
    return this.productosService.obtener(id);
  }

  @Post()
  @Roles(RolUsuario.ADMINISTRADOR, RolUsuario.LOGISTICA)
  crear(@Body() dto: CrearProductoDto) {
    return this.productosService.crear(dto);
  }

  @Patch(':id')
  @Roles(RolUsuario.ADMINISTRADOR, RolUsuario.LOGISTICA)
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: ActualizarProductoDto) {
    return this.productosService.actualizar(id, dto);
  }

  @Patch(':id/stock')
  @Roles(RolUsuario.ADMINISTRADOR, RolUsuario.LOGISTICA)
  actualizarStock(@Param('id', ParseIntPipe) id: number, @Body() dto: ActualizarStockDto) {
    return this.productosService.actualizarStock(id, dto);
  }

  @Post(':id/existencias')
  @Roles(RolUsuario.ADMINISTRADOR, RolUsuario.LOGISTICA)
  agregarExistencias(@Param('id', ParseIntPipe) id: number, @Body() dto: AgregarExistenciasDto) {
    return this.productosService.agregarExistencias(id, dto);
  }

  @Delete(':id')
  @Roles(RolUsuario.ADMINISTRADOR, RolUsuario.LOGISTICA)
  eliminar(@Param('id', ParseIntPipe) id: number) {
    return this.productosService.eliminar(id);
  }
}
