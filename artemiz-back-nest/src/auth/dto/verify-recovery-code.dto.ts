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

export class VerifyRecoveryCodeDto {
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
}
