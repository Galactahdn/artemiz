import { Test, TestingModule } from '@nestjs/testing';
import { PedidosController } from './pedidos.controller';
import { PedidosService } from './pedidos.service';

describe('PedidosController', () => {
  let controller: PedidosController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PedidosController],
      providers: [
        {
          provide: PedidosService,
          useValue: {
            crear: vi.fn(),
            listar: vi.fn(),
            listarEntregas: vi.fn(),
            listarHistorial: vi.fn(),
            obtener: vi.fn(),
            actualizarEstado: vi.fn(),
            eliminar: vi.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<PedidosController>(PedidosController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
