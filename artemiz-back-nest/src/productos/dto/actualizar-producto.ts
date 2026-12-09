import { IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class ActualizarProductoDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  nombre?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  tipo?: string;

  @IsOptional()
  @IsString()
  descripcion?: string;

  @IsOptional()
  @IsString()
  imagenUrl?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  precioVenta?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  precioDocena?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  stockMinimo?: number;
}