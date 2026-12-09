import {
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { CategoriaTarea } from '../../common/enums/categoria-tarea.enum';

export class ActualizarTareaDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  nombre?: string;

  @IsOptional()
  @IsEnum(CategoriaTarea)
  categoria?: CategoriaTarea;

  @IsOptional()
  @IsNumber()
  @Min(0)
  tarifaUnitaria?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  descripcion?: string;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
