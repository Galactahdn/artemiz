import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Pool } from 'pg';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { SendRecoveryCodeDto } from './dto/send-recovery-code.dto';
import { VerifyRecoveryCodeDto } from './dto/verify-recovery-code.dto';
import { EventoAcceso } from './enums/evento-acceso.enum';
import { RecaptchaService } from './recaptcha.service';
import { MailService } from './mail.service';
import {
  evaluarFuerzaPassword,
  NivelSeguridadPassword,
} from '../common/utils/password-strength.util';
import { UsuarioAutenticado } from '../common/decorators/usuario-actual.decorator';

interface UsuarioRecuperacion {
  id: number;
  email: string | null;
}

interface UsuarioCodigoRecuperacion {
  id: number;
  codigoHash: string | null;
  codigoVigente: boolean;
  intentos: number;
}

const MENSAJE_SOLICITUD_RECUPERACION =
  'Si los datos coinciden con una cuenta activa, se envio un codigo de recuperacion al correo registrado.';

@Injectable()
export class AuthService {
  private readonly maxIntentosFallidos = 3;
  private readonly maxIntentosRecuperacion = 5;
  private readonly segundosBloqueoBase = 30;
  private readonly minutosExpiracionRecuperacion = 15;

  constructor(
    @Inject('PG_POOL') private readonly pool: Pool,
    private readonly jwtService: JwtService,
    private readonly recaptchaService: RecaptchaService,
    private readonly mailService: MailService,
  ) {}

  async registrar(dto: RegisterDto) {
    const fuerzaPassword = evaluarFuerzaPassword(dto.password);
    if (fuerzaPassword === NivelSeguridadPassword.DEBIL) {
      throw new BadRequestException(
        'La contrasena es demasiado debil. Use al menos 8 caracteres, mayusculas, minusculas y numeros.',
      );
    }

    const existente = await this.pool.query(
      'SELECT id FROM usuarios WHERE username = $1',
      [dto.username],
    );
    if (existente.rows.length > 0) {
      throw new BadRequestException('El nombre de usuario ya esta en uso');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const result = await this.pool.query(
      `INSERT INTO usuarios (nombre_completo, username, email, password_hash, rol)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, nombre_completo, username, rol`,
      [dto.nombreCompleto, dto.username, dto.email || null, passwordHash, dto.rol],
    );

    return {
      mensaje: 'Usuario registrado exitosamente',
      usuario: result.rows[0],
      fuerzaPassword,
    };
  }

  async login(dto: LoginDto, ip?: string, browser?: string) {
    await this.recaptchaService.verificar(dto.captchaToken, ip);

    const userQuery = await this.pool.query(
      `SELECT
         id,
         nombre_completo,
         username,
         rol,
         password_hash,
         COALESCE(intentos_fallidos, 0) AS intentos_fallidos,
         bloqueado_hasta,
         CASE
           WHEN bloqueado_hasta IS NOT NULL AND bloqueado_hasta > NOW()
           THEN CEIL(EXTRACT(EPOCH FROM (bloqueado_hasta - NOW())))::int
           ELSE 0
         END AS segundos_restantes
       FROM usuarios
       WHERE LOWER(username) = LOWER($1) AND activo = true
       LIMIT 1`,
      [dto.username.trim()],
    );

    if (userQuery.rows.length === 0) {
      throw new UnauthorizedException('Credenciales invalidas');
    }

    const user = userQuery.rows[0];

    if (user.segundos_restantes > 0) {
      throw new UnauthorizedException(
        `Cuenta bloqueada temporalmente. Intente nuevamente en ${this.formatearTiempo(user.segundos_restantes)}.`,
      );
    }

    const passwordValida = await bcrypt.compare(dto.password, user.password_hash);

    if (!passwordValida) {
      const nuevosIntentos = Number(user.intentos_fallidos) + 1;

      if (nuevosIntentos >= this.maxIntentosFallidos) {
        const factorAumento = Math.pow(2, nuevosIntentos - this.maxIntentosFallidos);
        const segundosCastigo = this.segundosBloqueoBase * factorAumento;

        await this.pool.query(
          `UPDATE usuarios
           SET intentos_fallidos = $1,
               bloqueado_hasta = NOW() + ($2 || ' seconds')::interval
           WHERE id = $3`,
          [nuevosIntentos, segundosCastigo, user.id],
        );
        await this.registrarLogAcceso(user.id, EventoAcceso.FALLO, ip, browser);

        throw new UnauthorizedException(
          `Demasiados intentos fallidos (${nuevosIntentos}). Cuenta bloqueada por ${this.formatearTiempo(segundosCastigo)}.`,
        );
      }

      const restantes = this.maxIntentosFallidos - nuevosIntentos;
      await this.pool.query('UPDATE usuarios SET intentos_fallidos = $1 WHERE id = $2', [
        nuevosIntentos,
        user.id,
      ]);
      await this.registrarLogAcceso(user.id, EventoAcceso.FALLO, ip, browser);

      throw new UnauthorizedException(
        `Credenciales invalidas. Le queda(n) ${restantes} intento(s) antes del bloqueo.`,
      );
    }

    await this.pool.query(
      'UPDATE usuarios SET intentos_fallidos = 0, bloqueado_hasta = NULL WHERE id = $1',
      [user.id],
    );
    await this.registrarLogAcceso(user.id, EventoAcceso.INGRESO, ip, browser);

    const payload = { sub: user.id, username: user.username, rol: user.rol };
    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      usuario: {
        id: user.id,
        nombre: user.nombre_completo,
        username: user.username,
        rol: user.rol,
      },
    };
  }

  async logout(
    usuario: UsuarioAutenticado,
    ip?: string,
    browser?: string,
  ): Promise<{ mensaje: string }> {
    await this.registrarLogAcceso(usuario.id, EventoAcceso.SALIDA, ip, browser);
    return { mensaje: 'Sesion cerrada correctamente' };
  }

  async enviarCodigoRecuperacion(dto: SendRecoveryCodeDto): Promise<{ message: string }> {
    const identificador = dto.identifier.trim();
    const usuario = await this.buscarUsuarioActivoPorIdentificador(identificador);

    if (usuario?.email) {
      const codigo = this.generarCodigoRecuperacion();
      const codigoHash = await bcrypt.hash(codigo, 10);

      await this.pool.query(
        `UPDATE usuarios
         SET recovery_code_hash = $1,
             recovery_code_expires_at = NOW() + ($2 || ' minutes')::interval,
             recovery_code_attempts = 0
         WHERE id = $3`,
        [codigoHash, this.minutosExpiracionRecuperacion, usuario.id],
      );

      await this.mailService.enviarCodigoRecuperacion(usuario.email, codigo);
    }

    return { message: MENSAJE_SOLICITUD_RECUPERACION };
  }

  async verificarCodigoRecuperacion(
    dto: VerifyRecoveryCodeDto,
  ): Promise<{ valid: boolean; message: string }> {
    const usuario = await this.buscarUsuarioActivoConCodigo(dto.identifier.trim());
    await this.validarCodigoRecuperacion(usuario, dto.code);

    return { valid: true, message: 'Codigo verificado correctamente' };
  }

  async restablecerPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    const usuario = await this.buscarUsuarioActivoConCodigo(dto.identifier.trim());
    const usuarioValidado = await this.validarCodigoRecuperacion(usuario, dto.code);

    const fuerzaPassword = evaluarFuerzaPassword(dto.newPassword);
    if (fuerzaPassword === NivelSeguridadPassword.DEBIL) {
      throw new BadRequestException(
        'La nueva contrasena es demasiado debil. Usa al menos 8 caracteres, letras y numeros.',
      );
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 10);

    await this.pool.query(
      `UPDATE usuarios
       SET password_hash = $1,
           recovery_code_hash = NULL,
           recovery_code_expires_at = NULL,
           recovery_code_attempts = 0,
           intentos_fallidos = 0,
           bloqueado_hasta = NULL
       WHERE id = $2`,
      [passwordHash, usuarioValidado.id],
    );

    return { message: 'Contrasena actualizada correctamente. Ya puedes iniciar sesion.' };
  }

  async buscarPorId(id: number) {
    const userQuery = await this.pool.query(
      'SELECT id, nombre_completo, username, rol FROM usuarios WHERE id = $1',
      [id],
    );
    if (userQuery.rows.length === 0) {
      throw new NotFoundException('Usuario no encontrado');
    }
    return userQuery.rows[0];
  }

  private generarCodigoRecuperacion(): string {
    return crypto.randomInt(100000, 1000000).toString();
  }

  private async buscarUsuarioActivoPorIdentificador(
    identificador: string,
  ): Promise<UsuarioRecuperacion | null> {
    const resultado = await this.pool.query<UsuarioRecuperacion>(
      `SELECT id, email
       FROM usuarios
       WHERE activo = true
         AND (LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($1))
       LIMIT 1`,
      [identificador],
    );

    return resultado.rows[0] ?? null;
  }

  private async buscarUsuarioActivoConCodigo(
    identificador: string,
  ): Promise<UsuarioCodigoRecuperacion | null> {
    const resultado = await this.pool.query<UsuarioCodigoRecuperacion>(
      `SELECT id,
              recovery_code_hash AS "codigoHash",
              COALESCE(recovery_code_expires_at > NOW(), false) AS "codigoVigente",
              recovery_code_attempts AS "intentos"
       FROM usuarios
       WHERE activo = true
         AND (LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($1))
       LIMIT 1`,
      [identificador],
    );

    return resultado.rows[0] ?? null;
  }

  private async validarCodigoRecuperacion(
    usuario: UsuarioCodigoRecuperacion | null,
    codigo: string,
  ): Promise<UsuarioCodigoRecuperacion> {
    if (!usuario || !usuario.codigoHash) {
      throw new BadRequestException('Codigo de verificacion incorrecto');
    }

    if (!usuario.codigoVigente || usuario.intentos >= this.maxIntentosRecuperacion) {
      await this.limpiarRecuperacion(usuario.id);
      throw new BadRequestException(
        'El codigo de recuperacion expiro o supero el numero de intentos permitidos',
      );
    }

    const codigoValido = await bcrypt.compare(codigo, usuario.codigoHash);
    if (!codigoValido) {
      const intentos = usuario.intentos + 1;
      await this.pool.query(
        'UPDATE usuarios SET recovery_code_attempts = $1 WHERE id = $2',
        [intentos, usuario.id],
      );

      if (intentos >= this.maxIntentosRecuperacion) {
        await this.limpiarRecuperacion(usuario.id);
        throw new BadRequestException(
          'El codigo de recuperacion expiro o supero el numero de intentos permitidos',
        );
      }

      throw new BadRequestException('Codigo de verificacion incorrecto');
    }

    return usuario;
  }

  private async limpiarRecuperacion(usuarioId: number): Promise<void> {
    await this.pool.query(
      `UPDATE usuarios
       SET recovery_code_hash = NULL,
           recovery_code_expires_at = NULL,
           recovery_code_attempts = 0
       WHERE id = $1`,
      [usuarioId],
    );
  }

  private formatearTiempo(segundosTotales: number): string {
    if (segundosTotales < 60) {
      return `${segundosTotales} segundo(s)`;
    }
    const minutos = Math.floor(segundosTotales / 60);
    const segundos = segundosTotales % 60;
    return segundos > 0
      ? `${minutos} minuto(s) y ${segundos} segundo(s)`
      : `${minutos} minuto(s)`;
  }

  private async registrarLogAcceso(
    usuarioId: number,
    evento: EventoAcceso,
    ip?: string,
    browser?: string,
  ): Promise<void> {
    await this.pool.query(
      `INSERT INTO logs_acceso (usuario_id, ip, evento, browser)
       VALUES ($1, $2, $3, $4)`,
      [usuarioId, ip ?? null, evento, browser?.slice(0, 500) ?? null],
    );
  }
}
