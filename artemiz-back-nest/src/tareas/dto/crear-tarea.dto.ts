import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { CategoriaTarea } from '../../common/enums/categoria-tarea.enum';

export class CrearTareaDto {
  @IsString()
  @IsNotEmpty({ message: 'El nombre de la tarea es obligatorio' })
  @MaxLength(100)
  nombre!: string;

  @IsEnum(CategoriaTarea)
  categoria!: CategoriaTarea;

  @IsNumber()
  @Min(0)
  tarifaUnitaria!: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  descripcion?: string;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
