import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class SendRecoveryCodeDto {
  @ApiProperty({ example: 'prog', description: 'Nombre de usuario o correo electronico' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'El usuario o correo es obligatorio' })
  @IsNotEmpty({ message: 'El usuario o correo es obligatorio' })
  @MinLength(3, { message: 'El usuario o correo debe tener al menos 3 caracteres' })
  @MaxLength(150, { message: 'El usuario o correo no puede superar los 150 caracteres' })
  identifier!: string;
}
