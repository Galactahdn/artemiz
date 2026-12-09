import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Producto } from '../entities/producto.entity';
import { StockProducto } from '../entities/stock-producto.entity';
import { AlertasModule } from '../alertas/alertas.module';
import { RegistroTrabajoModule } from '../registro-trabajo/registro-trabajo.module';
import { ProductosController } from './productos.controller';
import { ProductosService } from './productos.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Producto, StockProducto]),
    AlertasModule,
    RegistroTrabajoModule,
  ],
  controllers: [ProductosController],
  providers: [ProductosService],
})
export class ProductosModule {}
