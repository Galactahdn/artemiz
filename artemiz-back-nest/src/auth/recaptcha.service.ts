import {
  BadRequestException,
  HttpException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface RespuestaRecaptcha {
  success: boolean;
  'error-codes'?: string[];
}

@Injectable()
export class RecaptchaService {
  constructor(private readonly configService: ConfigService) {}

  async verificar(token: string, ip?: string): Promise<void> {
    const tokenLimpio = typeof token === 'string' ? token.trim() : '';
    if (!tokenLimpio) {
      throw new BadRequestException('El token de reCAPTCHA es obligatorio');
    }

    const secret = this.configService.get<string>('RECAPTCHA_SECRET_KEY');
    if (!secret) {
      throw new ServiceUnavailableException('reCAPTCHA no esta configurado en el servidor');
    }

    const datos = new URLSearchParams({
      secret,
      response: tokenLimpio,
    });

    if (ip) {
      datos.set('remoteip', ip);
    }

    let respuesta: Response;
    try {
      respuesta = await fetch('https://www.google.com/recaptcha/api/siteverify', {
        method: 'POST',
        body: datos,
      });
    } catch {
      throw new ServiceUnavailableException('No se pudo contactar al servicio de reCAPTCHA');
    }

    if (!respuesta.ok) {
      throw new ServiceUnavailableException('El servicio de reCAPTCHA no esta disponible');
    }

    const resultado = (await respuesta.json()) as RespuestaRecaptcha;
    if (!resultado.success) {
      throw this.errorSegunCodigo(resultado['error-codes'] ?? []);
    }
  }

  private errorSegunCodigo(codigos: string[]): HttpException {
    if (codigos.includes('missing-input-secret') || codigos.includes('invalid-input-secret')) {
      return new ServiceUnavailableException(
        'La clave secreta de reCAPTCHA no es valida en el servidor',
      );
    }

    if (codigos.includes('timeout-or-duplicate')) {
      return new UnauthorizedException(
        'El reCAPTCHA expiro o ya fue utilizado. Marca la casilla nuevamente.',
      );
    }

    if (
      codigos.includes('missing-input-response') ||
      codigos.includes('invalid-input-response')
    ) {
      return new UnauthorizedException(
        'El token de reCAPTCHA no es valido. Marca la casilla nuevamente.',
      );
    }

    return new UnauthorizedException(
      'La verificacion de reCAPTCHA fallo. Intenta nuevamente.',
    );
  }
}
