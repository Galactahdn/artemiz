import { Column, Entity, JoinColumn, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { CategoriaProduccion } from '../common/enums/categoria-produccion.enum';
import { Usuario } from './usuario.entity';

@Entity('empleados')
export class Empleado {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ length: 150 })
  nombre!: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  telefono!: string | null;

  @Column({ name: 'numero_documento', type: 'varchar', length: 20, nullable: true })
  numeroDocumento!: string | null;

  @Column({
    type: 'enum',
    enum: CategoriaProduccion,
    enumName: 'categoria_produccion',
  })
  categoria!: CategoriaProduccion;

  @Column({ name: 'usuario_id', type: 'int', nullable: true })
  usuarioId!: number | null;

  @OneToOne(() => Usuario)
  @JoinColumn({ name: 'usuario_id' })
  usuario?: Usuario | null;

  @Column({ default: true })
  activo!: boolean;
}
