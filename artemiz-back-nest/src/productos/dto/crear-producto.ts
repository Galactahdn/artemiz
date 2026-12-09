import { IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CrearProductoDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  nombre!: string;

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

  @IsNumber()
  @Min(0)
  precioVenta!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  precioDocena?: number;

  @IsNumber()
  @Min(0)
  stockMinimo!: number;

  @IsNumber()
  @Min(0)
  stockInicial!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  stockListoInicial?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  empleadoId?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  tareaId?: number;
}
