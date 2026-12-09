//src/auth/dto/register.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsOptional, IsString, Length, MinLength } from 'class-validator';
import { RolUsuario } from '../../common/enums/rol.enum';

export class RegisterDto {
  @IsString()
  @Length(3, 150)
  nombreCompleto!: string;

  @IsString()
  @Length(3, 50)
  username!: string;

  @ApiProperty({ example: 'jcarolina@artemiz.com', required: false })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiProperty({ example: 'Cont2rasenia!Fuerte' })
  @IsString()
  @MinLength(8)
  password!: string;

  @ApiProperty({ enum: RolUsuario, example: RolUsuario.LOGISTICA })
  @IsEnum(RolUsuario)
  rol!: RolUsuario;
}