import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsString,
  Length,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class ResetPasswordDto {
  @ApiProperty({ example: 'prog', description: 'Nombre de usuario o correo electronico' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'El usuario o correo es obligatorio' })
  @IsNotEmpty({ message: 'El usuario o correo es obligatorio' })
  @MinLength(3, { message: 'El usuario o correo debe tener al menos 3 caracteres' })
  @MaxLength(150, { message: 'El usuario o correo no puede superar los 150 caracteres' })
  identifier!: string;

  @ApiProperty({ example: '123456', description: 'Codigo numerico de 6 digitos' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'El codigo de verificacion es obligatorio' })
  @IsNotEmpty({ message: 'El codigo de verificacion es obligatorio' })
  @Length(6, 6, { message: 'El codigo de verificacion debe tener 6 digitos' })
  @Matches(/^\d{6}$/, { message: 'El codigo de verificacion debe tener 6 digitos' })
  code!: string;

  @ApiProperty({ example: 'NuevaContrasenia2026!' })
  @IsString({ message: 'La nueva contrasena es obligatoria' })
  @IsNotEmpty({ message: 'La nueva contrasena es obligatoria' })
  @MinLength(8, { message: 'La nueva contrasena debe tener al menos 8 caracteres' })
  @MaxLength(72, { message: 'La nueva contrasena no puede superar los 72 caracteres' })
  @Matches(/[A-Za-z]/, { message: 'La nueva contrasena debe incluir al menos una letra' })
  @Matches(/[0-9]/, { message: 'La nueva contrasena debe incluir al menos un numero' })
  newPassword!: string;
}
