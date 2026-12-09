import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Empleado } from './empleado.entity';
import { Tarea } from './tarea.entity';
import { Pedido } from './pedido.entity';
import { Producto } from './producto.entity';
import { Usuario } from './usuario.entity';

@Entity('registro_trabajo')
export class RegistroTrabajo {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'empleado_id', type: 'int', nullable: true })
  empleadoId!: number | null;

  @ManyToOne(() => Empleado)
  @JoinColumn({ name: 'empleado_id' })
  empleado?: Empleado | null;

  @Column({ name: 'usuario_id', type: 'int', nullable: true })
  usuarioId!: number | null;

  @ManyToOne(() => Usuario)
  @JoinColumn({ name: 'usuario_id' })
  usuario?: Usuario | null;

  @Column({ name: 'tarea_id', type: 'int' })
  tareaId!: number;

  @ManyToOne(() => Tarea)
  @JoinColumn({ name: 'tarea_id' })
  tarea?: Tarea;

  @Column({ name: 'pedido_id', type: 'int', nullable: true })
  pedidoId!: number | null;

  @ManyToOne(() => Pedido)
  @JoinColumn({ name: 'pedido_id' })
  pedido?: Pedido | null;

  @Column({ name: 'producto_id', type: 'int', nullable: true })
  productoId!: number | null;

  @ManyToOne(() => Producto)
  @JoinColumn({ name: 'producto_id' })
  producto?: Producto | null;

  @Column({ type: 'int' })
  cantidad!: number;

  @Column({
    name: 'monto_comision',
    type: 'numeric',
    precision: 10,
    scale: 2,
    default: 0,
  })
  montoComision!: number;

  @Column({ type: 'date' })
  fecha!: string;

  @Column({ type: 'text', nullable: true })
  observaciones!: string | null;

  @Column({ default: true })
  activo!: boolean;
}
