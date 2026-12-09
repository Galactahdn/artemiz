import { IsInt, Min } from 'class-validator';

export class CrearDetalleDto {
  @IsInt()
  productoId!: number;

  @IsInt()
  @Min(1)
  cantidad!: number;
}