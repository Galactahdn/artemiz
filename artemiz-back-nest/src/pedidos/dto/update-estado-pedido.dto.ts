import { IsEnum, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { EstadoPedido } from '../enums/estado-pedido.enum';

export class UpdateEstadoPedidoDto {
  @IsEnum(EstadoPedido)
  estado!: EstadoPedido;

  @IsOptional()
  @IsInt()
  @Min(1)
  empleadoId?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  usuarioId?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  tareaId?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  observaciones?: string;
}
