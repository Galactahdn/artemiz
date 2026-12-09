import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RegistroTrabajo } from '../entities/registro-trabajo.entity';
import { Empleado } from '../entities/empleado.entity';
import { Usuario } from '../entities/usuario.entity';
import { Tarea } from '../entities/tarea.entity';
import { Pedido } from '../entities/pedido.entity';
import { Producto } from '../entities/producto.entity';
import { RegistroTrabajoController } from './registro-trabajo.controller';
import { RegistroTrabajoService } from './registro-trabajo.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([RegistroTrabajo, Empleado, Usuario, Tarea, Pedido, Producto]),
  ],
  controllers: [RegistroTrabajoController],
  providers: [RegistroTrabajoService],
  exports: [RegistroTrabajoService],
})
export class RegistroTrabajoModule {}
