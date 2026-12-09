import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { TipoAlerta } from '../alertas/enums/tipo-alerta.enum';

@Entity('alertas_stock')
export class AlertaStock {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'enum', enum: TipoAlerta, enumName: 'tipo_alerta' })
  tipo!: TipoAlerta;

  @Column({ name: 'referencia_id' })
  referenciaId!: number;

  @Column({ type: 'text' })
  mensaje!: string;

  @Column({ default: false })
  leida!: boolean;

  @Column({ default: false })
  atendida!: boolean;

  @CreateDateColumn({ name: 'creado_en' })
  creadoEn!: Date;
}
