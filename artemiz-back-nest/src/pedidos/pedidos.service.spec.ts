import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, EntityManager } from 'typeorm';
import { Pedido } from '../entities/pedido.entity';
import { Empleado } from '../entities/empleado.entity';
import { Tarea } from '../entities/tarea.entity';
import { AlertasService } from '../alertas/alertas.service';
import { RegistroTrabajoService } from '../registro-trabajo/registro-trabajo.service';
import { CategoriaProduccion } from '../common/enums/categoria-produccion.enum';
import { CategoriaTarea } from '../common/enums/categoria-tarea.enum';
import { EstadoPedido } from './enums/estado-pedido.enum';
import { PedidosService } from './pedidos.service';

describe('PedidosService', () => {
  let service: PedidosService;
  let manager: {
    findOne: ReturnType<typeof vi.fn>;
    find: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
  };
  let registroTrabajoService: { registrarConManager: ReturnType<typeof vi.fn> };
  let pedido: Pedido;

  beforeEach(async () => {
    pedido = {
      id: 10,
      estado: EstadoPedido.SUBLIMADO,
      activo: true,
      usuarioId: null,
      ubicacionEntrega: 'Correos',
      comisionEntrega: 0,
    } as Pedido;

    manager = {
      findOne: vi.fn(async (entidad: unknown) => {
        if (entidad === Pedido) return pedido;
        return null;
      }),
      find: vi.fn(async () => [
        { pedidoId: pedido.id, productoId: 1, cantidad: 3, activo: true },
      ]),
      save: vi.fn(async (valor: unknown) => valor),
      create: vi.fn((_entidad: unknown, valor: unknown) => valor),
    };

    registroTrabajoService = { registrarConManager: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PedidosService,
        {
          provide: getRepositoryToken(Pedido),
          useValue: {
            find: vi.fn(),
            findOne: vi.fn(),
            save: vi.fn(),
            createQueryBuilder: vi.fn(),
          },
        },
        {
          provide: DataSource,
          useValue: {
            transaction: vi.fn(async (callback: (m: EntityManager) => unknown) =>
              callback(manager as unknown as EntityManager),
            ),
          },
        },
        {
          provide: AlertasService,
          useValue: {
            crear: vi.fn(),
            crearAlertaStockMinimo: vi.fn(),
          },
        },
        {
          provide: RegistroTrabajoService,
          useValue: registroTrabajoService,
        },
      ],
    }).compile();

    service = module.get<PedidosService>(PedidosService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('exige empleado al pasar a Costura', async () => {
    await expect(
      service.actualizarEstado(pedido.id, { estado: EstadoPedido.COSTURA }),
    ).rejects.toThrow(BadRequestException);

    expect(registroTrabajoService.registrarConManager).not.toHaveBeenCalled();
  });

  it('rechaza usuarios de ventas/delivery en etapas de taller', async () => {
    await expect(
      service.actualizarEstado(pedido.id, {
        estado: EstadoPedido.COSTURA,
        usuarioId: 4,
        tareaId: 2,
      }),
    ).rejects.toThrow('empleado');
  });

  it('rechaza un empleado de otra categoria', async () => {
    manager.findOne.mockImplementation(async (entidad: unknown) => {
      if (entidad === Pedido) return pedido;
      if (entidad === Empleado) {
        return { id: 7, categoria: CategoriaProduccion.SUBLIMADO, activo: true };
      }
      return null;
    });

    await expect(
      service.actualizarEstado(pedido.id, {
        estado: EstadoPedido.COSTURA,
        empleadoId: 7,
        tareaId: 2,
      }),
    ).rejects.toThrow('no pertenece a la categoria costura');
  });

  it('rechaza una tarea de otra categoria', async () => {
    manager.findOne.mockImplementation(async (entidad: unknown) => {
      if (entidad === Pedido) return pedido;
      if (entidad === Empleado) {
        return { id: 7, categoria: CategoriaProduccion.COSTURA, activo: true };
      }
      if (entidad === Tarea) {
        return { id: 1, categoria: CategoriaTarea.SUBLIMADO, activo: true };
      }
      return null;
    });

    await expect(
      service.actualizarEstado(pedido.id, {
        estado: EstadoPedido.COSTURA,
        empleadoId: 7,
        tareaId: 1,
      }),
    ).rejects.toThrow('no pertenece a la categoria costura');
  });

  it('registra el trabajo con la cantidad total del pedido', async () => {
    manager.findOne.mockImplementation(async (entidad: unknown) => {
      if (entidad === Pedido) return pedido;
      if (entidad === Empleado) {
        return { id: 7, categoria: CategoriaProduccion.COSTURA, activo: true };
      }
      if (entidad === Tarea) {
        return { id: 2, categoria: CategoriaTarea.COSTURA, activo: true };
      }
      return null;
    });

    const resultado = await service.actualizarEstado(pedido.id, {
      estado: EstadoPedido.COSTURA,
      empleadoId: 7,
      tareaId: 2,
      observaciones: 'Costura completa',
    });

    expect(registroTrabajoService.registrarConManager).toHaveBeenCalledWith(
      manager,
      expect.objectContaining({
        empleadoId: 7,
        usuarioId: null,
        tareaId: 2,
        pedidoId: pedido.id,
        cantidad: 3,
        observaciones: 'Costura completa',
      }),
    );
    expect(resultado.estado).toBe(EstadoPedido.COSTURA);
  });
});
