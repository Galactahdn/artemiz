import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Cliente } from './cliente.entity';
import { DetallePedido } from './detalle-pedido.entity';

@Entity('pedidos')
export class Pedido {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'cliente_id' })
  clienteId!: number;

  @ManyToOne(() => Cliente)
  @JoinColumn({ name: 'cliente_id' })
  cliente!: Cliente;

  @Column({ name: 'usuario_id', type: 'int', nullable: true })
  usuarioId!: number | null;

  @Column({ default: 'Pendiente' })
  estado!: string;

  @CreateDateColumn({ name: 'fecha_pedido' })
  fechaPedido!: Date;

  @Column({ name: 'fecha_entrega_estimada', type: 'date', nullable: true })
  fechaEntregaEstimada!: string | null;

  @Column({ name: 'ubicacion_entrega', type: 'text', nullable: true })
  ubicacionEntrega!: string | null;

  @Column({ name: 'direccion_entrega', type: 'text', nullable: true })
  direccionEntrega!: string | null;

  @Column({
    name: 'comision_entrega',
    type: 'numeric',
    precision: 10,
    scale: 2,
    default: 0,
  })
  comisionEntrega!: number;

  @Column({ name: 'delivery_especial', default: false })
  deliveryEspecial!: boolean;

  @Column({ type: 'numeric', precision: 10, scale: 2, default: 0 })
  total!: number;

  @Column({ default: true })
  activo!: boolean;

  @Column({ name: 'fecha_sublimado', type: 'timestamp', nullable: true })
  fechaSublimado!: Date | null;

  @Column({ name: 'fecha_listo_entrega', type: 'timestamp', nullable: true })
  fechaListoEntrega!: Date | null;

  @Column({ name: 'fecha_entregado', type: 'timestamp', nullable: true })
  fechaEntregado!: Date | null;

  @OneToMany(() => DetallePedido, (detalle) => detalle.pedido, { cascade: true })
  detalles!: DetallePedido[];
}
