import { IsInt, IsNumber, IsOptional, Min } from 'class-validator';

export class ActualizarStockDto {
  @IsOptional()
  @IsNumber()
  @Min(0)
  cantidadBase?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  cantidadLista?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  empleadoId?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  tareaId?: number;
}
