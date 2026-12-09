import { IsInt, IsNumber, IsOptional, Min } from 'class-validator';

export class AgregarExistenciasDto {
  @IsNumber()
  @Min(0.01)
  cantidad!: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  empleadoId?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  tareaId?: number;
}
