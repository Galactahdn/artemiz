import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Pedido } from '../entities/pedido.entity';
import { DetallePedido } from '../entities/detalle-pedido.entity';
import { Cliente } from '../entities/cliente.entity';
import { Producto } from '../entities/producto.entity';
import { StockProducto } from '../entities/stock-producto.entity';
import { AlertasModule } from '../alertas/alertas.module';
import { RegistroTrabajoModule } from '../registro-trabajo/registro-trabajo.module';
import { PedidosController } from './pedidos.controller';
import { PedidosService } from './pedidos.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Pedido, DetallePedido, Cliente, Producto, StockProducto]),
    AlertasModule,
    RegistroTrabajoModule,
  ],
  controllers: [PedidosController],
  providers: [PedidosService],
  exports: [PedidosService],
})
export class PedidosModule {}
