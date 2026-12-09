import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { CategoriaProduccion } from '../../common/enums/categoria-produccion.enum';

export class ActualizarEmpleadoDto {
  @IsOptional()
  @IsString()
  @MaxLength(150)
  nombre?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  telefono?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  numeroDocumento?: string;

  @IsOptional()
  @IsEnum(CategoriaProduccion)
  categoria?: CategoriaProduccion;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
