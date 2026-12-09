import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { CategoriaTarea } from '../common/enums/categoria-tarea.enum';

@Entity('tareas')
export class Tarea {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ length: 100 })
  nombre!: string;

  @Column({
    type: 'enum',
    enum: CategoriaTarea,
    enumName: 'categoria_tarea',
  })
  categoria!: CategoriaTarea;

  @Column({
    name: 'tarifa_unitaria',
    type: 'numeric',
    precision: 10,
    scale: 2,
    default: 0,
  })
  tarifaUnitaria!: number;

  @Column({ type: 'text', nullable: true })
  descripcion!: string | null;

  @Column({ default: true })
  activo!: boolean;
}
