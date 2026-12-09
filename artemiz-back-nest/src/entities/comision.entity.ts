import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Empleado } from './empleado.entity';
import { Usuario } from './usuario.entity';
import { RegistroTrabajo } from './registro-trabajo.entity';
import { TipoMovimientoComision } from '../comisiones/enums/tipo-movimiento-comision.enum';

@Entity('comisiones')
export class Comision {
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

  @Column({ name: 'registro_trabajo_id', type: 'int', nullable: true })
  registroTrabajoId!: number | null;

  @ManyToOne(() => RegistroTrabajo)
  @JoinColumn({ name: 'registro_trabajo_id' })
  registroTrabajo?: RegistroTrabajo | null;

  @Column({
    name: 'tipo_movimiento',
    type: 'enum',
    enum: TipoMovimientoComision,
    enumName: 'tipo_movimiento_comision',
    default: TipoMovimientoComision.LIQUIDACION,
  })
  tipoMovimiento!: TipoMovimientoComision;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  monto!: number;

  @Column({ type: 'text', nullable: true })
  observacion!: string | null;

  @Column({ name: 'creado_por', type: 'int', nullable: true })
  creadoPor!: number | null;

  @CreateDateColumn({ name: 'fecha' })
  fecha!: Date;

  @Column({ default: true })
  activo!: boolean;
}
