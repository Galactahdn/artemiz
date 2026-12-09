import {
  ArrayNotEmpty,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class LiquidarComisionDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  empleadoId?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  usuarioId?: number;

  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @IsInt({ each: true })
  registroTrabajoIds?: number[];

  @IsOptional()
  @IsString()
  @MaxLength(500)
  observacion?: string;
}
