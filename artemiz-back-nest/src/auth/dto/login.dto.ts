import {
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class LoginDto {
  @IsString({ message: 'El usuario no es valido' })
  @IsNotEmpty({ message: 'El usuario es obligatorio' })
  @MaxLength(50, { message: 'El usuario no puede superar los 50 caracteres' })
  username!: string;

  @IsString({ message: 'La contrasena no es valida' })
  @IsNotEmpty({ message: 'La contrasena es obligatoria' })
  @MinLength(8, { message: 'La contrasena debe tener al menos 8 caracteres' })
  @MaxLength(72, { message: 'La contrasena no puede superar los 72 caracteres' })
  password!: string;

  @IsString({ message: 'Debes completar el reCAPTCHA' })
  @IsNotEmpty({ message: 'Debes completar el reCAPTCHA' })
  @Matches(/\S/, { message: 'Debes completar el reCAPTCHA' })
  @ValidateIf((dto: LoginDto) => typeof dto.captchaToken === 'string')
  @MaxLength(10000, { message: 'El token de reCAPTCHA no es valido' })
  captchaToken!: string;
}
