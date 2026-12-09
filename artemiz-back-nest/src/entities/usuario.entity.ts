import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { RolUsuario } from '../common/enums/rol.enum';

@Entity('usuarios')
export class Usuario {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'nombre_completo', length: 150 })
  nombreCompleto!: string;

  @Column({ length: 50 })
  username!: string;

  @Column({ type: 'varchar', length: 150, nullable: true })
  email!: string | null;

  @Column({ name: 'password_hash', select: false })
  passwordHash!: string;

  @Column({
    name: 'recovery_code_hash',
    type: 'varchar',
    length: 255,
    nullable: true,
    select: false,
  })
  recoveryCodeHash!: string | null;

  @Column({
    name: 'recovery_code_expires_at',
    type: 'timestamp',
    nullable: true,
    select: false,
  })
  recoveryCodeExpiresAt!: Date | null;

  @Column({ name: 'recovery_code_attempts', type: 'int', default: 0 })
  recoveryCodeAttempts!: number;

  @Column({ type: 'enum', enum: RolUsuario, enumName: 'rol_usuario' })
  rol!: RolUsuario;

  @Column({ default: true })
  activo!: boolean;
}
