import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import { CategoriaProduccion } from '../../common/enums/categoria-produccion.enum';

export class ListarEmpleadosDto {
  @IsOptional()
  @IsEnum(CategoriaProduccion)
  categoria?: CategoriaProduccion;

  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  activo?: boolean;

  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  incluirInactivos?: boolean;
}
