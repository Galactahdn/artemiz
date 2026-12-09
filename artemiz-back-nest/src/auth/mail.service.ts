import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly configService: ConfigService) {}

  async enviarCodigoRecuperacion(destino: string, codigo: string): Promise<boolean> {
    const host = this.configService.get<string>('SMTP_HOST');
    const port = Number(this.configService.get<string>('SMTP_PORT') || '587');
    const user = this.configService.get<string>('SMTP_USER');
    const pass = this.configService.get<string>('SMTP_PASS');
    const from = this.configService.get<string>('SMTP_FROM') || user;

    if (!host || !user || !pass || !from) {
      this.logger.error(
        'No se pudo enviar el codigo de recuperacion: la configuracion SMTP esta incompleta.',
      );
      this.registrarCodigoDePrueba(destino, codigo);
      return false;
    }

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    try {
      await transporter.sendMail({
        from,
        to: destino,
        subject: 'Codigo de recuperacion - ARTEMIZ',
        text: this.construirMensajeTexto(codigo),
        html: this.construirMensajeHtml(codigo),
      });
      return true;
    } catch (error) {
      const detalle = error instanceof Error ? error.stack : String(error);
      this.logger.error(
        `No se pudo enviar el codigo de recuperacion a ${destino}.`,
        detalle,
      );
      this.registrarCodigoDePrueba(destino, codigo);
      return false;
    }
  }

  private registrarCodigoDePrueba(destino: string, codigo: string): void {
    if ((this.configService.get<string>('NODE_ENV') || 'development') === 'production') {
      return;
    }
    this.logger.warn(`Codigo de recuperacion para ${destino}: ${codigo}`);
  }

  private construirMensajeTexto(codigo: string): string {
    return [
      'Recuperacion de contrasena - ARTEMIZ',
      '',
      `Tu codigo de recuperacion es: ${codigo}`,
      'El codigo vence en 15 minutos y es de un solo uso.',
      'Si no solicitaste este cambio, puedes ignorar este mensaje.',
    ].join('\n');
  }

  private construirMensajeHtml(codigo: string): string {
    return `
      <div style="margin: 0; padding: 32px 16px; background-color: #dfd9d8; font-family: Arial, Helvetica, sans-serif;">
        <div style="max-width: 520px; margin: 0 auto; background-color: #ffffff; border: 1px solid #a67ca3; border-radius: 10px; overflow: hidden;">
          <div style="padding: 24px 28px; background-color: #563959;">
            <h1 style="margin: 0; color: #ffffff; font-size: 22px; letter-spacing: 2px;">ARTEMIZ</h1>
          </div>
          <div style="padding: 28px;">
            <p style="margin: 0 0 14px; color: #0d0d0d; font-size: 15px;">
              Recibimos una solicitud para restablecer la contrasena de tu cuenta.
            </p>
            <p style="margin: 0 0 10px; color: #0d0d0d; font-size: 15px;">
              Tu codigo de recuperacion es:
            </p>
            <div style="margin: 0 0 18px; padding: 16px; background-color: #f6f1f4; border: 1px solid #ac5b86; border-radius: 8px; text-align: center;">
              <span style="color: #9c4065; font-size: 32px; font-weight: 700; letter-spacing: 8px;">${codigo}</span>
            </div>
            <p style="margin: 0 0 8px; color: #563959; font-size: 14px;">
              El codigo vence en 15 minutos y es de un solo uso.
            </p>
            <p style="margin: 0; color: #563959; font-size: 14px;">
              Si no solicitaste este cambio, puedes ignorar este mensaje.
            </p>
          </div>
          <div style="padding: 16px 28px; background-color: #f6f1f4; border-top: 1px solid #a67ca3;">
            <p style="margin: 0; color: #a67ca3; font-size: 12px;">
              Este es un mensaje automatico de ARTEMIZ.
            </p>
          </div>
        </div>
      </div>
    `;
  }
}
