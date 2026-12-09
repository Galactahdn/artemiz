import { Type } from 'class-transformer';
import { IsDateString, IsInt, IsOptional } from 'class-validator';

export class ListarRegistroTrabajoDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  empleadoId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  usuarioId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  tareaId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  pedidoId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  productoId?: number;

  @IsOptional()
  @IsDateString()
  desde?: string;

  @IsOptional()
  @IsDateString()
  hasta?: string;
}
