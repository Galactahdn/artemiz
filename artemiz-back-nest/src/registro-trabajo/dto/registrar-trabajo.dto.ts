import {
  IsDateString,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class RegistrarTrabajoDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  empleadoId?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  usuarioId?: number;

  @IsInt()
  @Min(1)
  tareaId!: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  pedidoId?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  productoId?: number;

  @IsInt()
  @Min(1)
  cantidad!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  montoComision?: number;

  @IsOptional()
  @IsDateString()
  fecha?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  observaciones?: string;
}
