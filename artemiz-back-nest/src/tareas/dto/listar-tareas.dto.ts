import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import { CategoriaTarea } from '../../common/enums/categoria-tarea.enum';

export class ListarTareasDto {
  @IsOptional()
  @IsEnum(CategoriaTarea)
  categoria?: CategoriaTarea;

  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  activo?: boolean;

  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  incluirInactivos?: boolean;
}
