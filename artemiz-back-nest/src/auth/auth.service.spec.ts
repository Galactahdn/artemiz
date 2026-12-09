import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service.js';
import { MailService } from './mail.service.js';
import { RecaptchaService } from './recaptcha.service.js';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: 'PG_POOL',
          useValue: { query: vi.fn() },
        },
        {
          provide: JwtService,
          useValue: { sign: vi.fn() },
        },
        {
          provide: RecaptchaService,
          useValue: { verificar: vi.fn() },
        },
        {
          provide: MailService,
          useValue: { enviarCodigoRecuperacion: vi.fn() },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
