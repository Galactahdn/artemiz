import { Body, Controller, Headers, HttpCode, Ip, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { SendRecoveryCodeDto } from './dto/send-recovery-code.dto';
import { VerifyRecoveryCodeDto } from './dto/verify-recovery-code.dto';
import { Public } from '../common/decorators/public.decorator';
import {
  UsuarioActual,
  UsuarioAutenticado,
} from '../common/decorators/usuario-actual.decorator';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  login(
    @Body() dto: LoginDto,
    @Ip() ip: string,
    @Headers('user-agent') browser?: string,
  ) {
    return this.authService.login(dto, ip, browser);
  }

  @Public()
  @Post('send-recovery-code')
  @HttpCode(200)
  enviarCodigoRecuperacion(@Body() dto: SendRecoveryCodeDto) {
    return this.authService.enviarCodigoRecuperacion(dto);
  }

  @Public()
  @Post('verify-code')
  @HttpCode(200)
  verificarCodigoRecuperacion(@Body() dto: VerifyRecoveryCodeDto) {
    return this.authService.verificarCodigoRecuperacion(dto);
  }

  @Public()
  @Post('reset-password')
  @HttpCode(200)
  restablecerPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.restablecerPassword(dto);
  }

  @Post('logout')
  @HttpCode(200)
  logout(
    @UsuarioActual() usuario: UsuarioAutenticado,
    @Ip() ip: string,
    @Headers('user-agent') browser?: string,
  ) {
    return this.authService.logout(usuario, ip, browser);
  }
}
