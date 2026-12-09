import {
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { TipoMovimientoComision } from '../enums/tipo-movimiento-comision.enum';

export class AjusteComisionDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  empleadoId?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  usuarioId?: number;

  @IsEnum(TipoMovimientoComision)
  tipo!: TipoMovimientoComision;

  @IsNumber()
  @Min(0.01)
  monto!: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  observacion?: string;
}
