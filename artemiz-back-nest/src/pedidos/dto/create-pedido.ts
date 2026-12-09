import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class ItemPedidoDto {
  @IsInt()
  @Min(1)
  productoId!: number;

  @IsInt()
  @Min(1)
  cantidad!: number;
}

export class ClienteNuevoDto {
  @IsString()
  @IsNotEmpty({ message: 'El nombre del cliente es obligatorio' })
  @MaxLength(150)
  nombre!: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  telefono?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  direccion?: string;
}

export class CreatePedidoDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  clienteId?: number;

  @IsOptional()
  @ValidateNested()
  @Type(() => ClienteNuevoDto)
  clienteNuevo?: ClienteNuevoDto;

  @IsOptional()
  @IsDateString()
  fechaEntregaEstimada?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  ubicacionEntrega?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  direccionEntrega?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  comisionEntrega?: number;

  @IsOptional()
  @IsBoolean()
  deliveryEspecial?: boolean;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ItemPedidoDto)
  items!: ItemPedidoDto[];
}
