import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { CategoriaProduccion } from '../../common/enums/categoria-produccion.enum';

export class CrearUsuarioEmpleadoDto {
  @IsString()
  @Length(3, 50, { message: 'El usuario debe tener entre 3 y 50 caracteres' })
  @Matches(/^[A-Za-z0-9._-]+$/, {
    message: 'El usuario solo puede contener letras, numeros, punto, guion y guion bajo',
  })
  username!: string;

  @IsOptional()
  @IsEmail({}, { message: 'El correo no tiene un formato valido' })
  @MaxLength(150)
  email?: string;

  @IsString()
  @MinLength(8, { message: 'La contrasena debe tener al menos 8 caracteres' })
  @MaxLength(72)
  @Matches(/[a-z]/, { message: 'La contrasena debe incluir una minuscula' })
  @Matches(/[A-Z]/, { message: 'La contrasena debe incluir una mayuscula' })
  @Matches(/[0-9]/, { message: 'La contrasena debe incluir un numero' })
  password!: string;
}

export class CrearEmpleadoDto {
  @IsString()
  @IsNotEmpty({ message: 'El nombre del empleado es obligatorio' })
  @MaxLength(150)
  nombre!: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  telefono?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  numeroDocumento?: string;

  @IsEnum(CategoriaProduccion)
  categoria!: CategoriaProduccion;

  @IsOptional()
  @ValidateNested()
  @Type(() => CrearUsuarioEmpleadoDto)
  usuario?: CrearUsuarioEmpleadoDto;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
