import { IsDateString, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { EstadoPedido } from '../enums/estado-pedido.enum';

export class ListarPedidosDto {
  @IsOptional()
  @IsEnum(EstadoPedido)
  estado?: EstadoPedido;

  @IsOptional()
  @IsDateString()
  desde?: string;

  @IsOptional()
  @IsDateString()
  hasta?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  buscar?: string;
}
