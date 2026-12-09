import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Producto } from '../entities/producto.entity';
import { StockProducto } from '../entities/stock-producto.entity';
import { AlertasService } from '../alertas/alertas.service';
import { RegistroTrabajoService } from '../registro-trabajo/registro-trabajo.service';
import { ProductosService } from './productos.service';

describe('ProductosService', () => {
  let service: ProductosService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductosService,
        {
          provide: getRepositoryToken(Producto),
          useValue: {
            find: vi.fn(),
            findOne: vi.fn(),
            save: vi.fn(),
            create: vi.fn(),
          },
        },
        {
          provide: getRepositoryToken(StockProducto),
          useValue: {
            save: vi.fn(),
            create: vi.fn(),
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
          useValue: {
            registrarConManager: vi.fn(),
          },
        },
        {
          provide: DataSource,
          useValue: { transaction: vi.fn() },
        },
      ],
    }).compile();

    service = module.get<ProductosService>(ProductosService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
