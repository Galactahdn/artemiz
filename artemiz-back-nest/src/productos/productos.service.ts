import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { Producto } from '../entities/producto.entity';
import { StockProducto } from '../entities/stock-producto.entity';
import { AlertasService } from '../alertas/alertas.service';
import { RegistroTrabajoService } from '../registro-trabajo/registro-trabajo.service';
import { CrearProductoDto } from './dto/crear-producto';
import { ActualizarProductoDto } from './dto/actualizar-producto';
import { AgregarExistenciasDto } from './dto/agregar-existencias';
import { ActualizarStockDto } from './dto/actualizar-stock.dto';

@Injectable()
export class ProductosService {
  constructor(
    @InjectRepository(Producto)
    private readonly productoRepo: Repository<Producto>,
    private readonly alertasService: AlertasService,
    private readonly registroTrabajoService: RegistroTrabajoService,
    private readonly dataSource: DataSource,
  ) {}

  async listar(): Promise<Producto[]> {
    return this.productoRepo.find({
      where: { activo: true },
      relations: { stock: true },
      order: { nombre: 'ASC' },
    });
  }

  async obtener(id: number): Promise<Producto> {
    const producto = await this.productoRepo.findOne({
      where: { id, activo: true },
      relations: { stock: true },
    });
    if (!producto) throw new NotFoundException('Producto no encontrado');
    return producto;
  }

  async crear(dto: CrearProductoDto): Promise<Producto> {
    const registrarTrabajo = this.validarDatosProduccion(dto.empleadoId, dto.tareaId);

    const productoGuardado = await this.dataSource.transaction(async (manager) => {
      const nuevoProducto = manager.create(Producto, {
        nombre: dto.nombre.trim(),
        tipo: dto.tipo?.trim() || null,
        descripcion: dto.descripcion?.trim() || null,
        precioVenta: dto.precioVenta,
        precioDocena: dto.precioDocena ?? 0,
        imagenUrl: dto.imagenUrl?.trim() || null,
        stockMinimo: dto.stockMinimo,
      });

      const nuevoStock = manager.create(StockProducto, {
        cantidadBase: dto.stockInicial,
        cantidadLista: dto.stockListoInicial ?? 0,
      });

      nuevoProducto.stock = nuevoStock;

      const guardado = await manager.save(nuevoProducto);

      const stockListoInicial = Number(dto.stockListoInicial ?? 0);
      if (registrarTrabajo && stockListoInicial > 0) {
        await this.registrarProduccion(manager, {
          empleadoId: dto.empleadoId as number,
          tareaId: dto.tareaId as number,
          productoId: guardado.id,
          cantidad: stockListoInicial,
          observaciones: 'Produccion inicial de stock listo',
        });
      }

      return guardado;
    });

    const productoConStock = await this.obtener(productoGuardado.id);
    await this.verificarStockMinimo(productoConStock);
    return productoConStock;
  }

  async actualizar(id: number, dto: ActualizarProductoDto): Promise<Producto> {
    const producto = await this.obtener(id);

    if (dto.nombre !== undefined) producto.nombre = dto.nombre.trim();
    if (dto.tipo !== undefined) producto.tipo = dto.tipo?.trim() || null;
    if (dto.descripcion !== undefined) producto.descripcion = dto.descripcion?.trim() || null;
    if (dto.imagenUrl !== undefined) producto.imagenUrl = dto.imagenUrl?.trim() || null;
    if (dto.precioVenta !== undefined) producto.precioVenta = dto.precioVenta;
    if (dto.precioDocena !== undefined) producto.precioDocena = dto.precioDocena;
    if (dto.stockMinimo !== undefined) producto.stockMinimo = dto.stockMinimo;

    await this.productoRepo.save(producto);
    const productoGuardado = await this.obtener(id);
    await this.verificarStockMinimo(productoGuardado);
    return productoGuardado;
  }

  async agregarExistencias(id: number, dto: AgregarExistenciasDto): Promise<Producto> {
    const producto = await this.obtener(id);
    const registrarTrabajo = this.validarDatosProduccion(dto.empleadoId, dto.tareaId);

    await this.dataSource.transaction(async (manager) => {
      let stock = await manager.findOne(StockProducto, {
        where: { productoId: id },
        lock: { mode: 'pessimistic_write' },
      });

      if (!stock) {
        stock = manager.create(StockProducto, {
          productoId: id,
          cantidadBase: 0,
          cantidadLista: 0,
        });
      }

      stock.cantidadBase = Number(stock.cantidadBase) + Number(dto.cantidad);
      await manager.save(stock);

      if (registrarTrabajo) {
        await this.registrarProduccion(manager, {
          empleadoId: dto.empleadoId as number,
          tareaId: dto.tareaId as number,
          productoId: id,
          cantidad: dto.cantidad,
          observaciones: `Produccion agregada al stock base de ${producto.nombre}`,
        });
      }
    });

    const actualizado = await this.obtener(id);
    await this.verificarStockMinimo(actualizado);
    return actualizado;
  }

  async actualizarStock(id: number, dto: ActualizarStockDto): Promise<Producto> {
    if (
      dto.cantidadBase === undefined &&
      dto.cantidadLista === undefined &&
      dto.empleadoId === undefined &&
      dto.tareaId === undefined
    ) {
      return this.obtener(id);
    }

    await this.obtener(id);
    const registrarTrabajo = this.validarDatosProduccion(dto.empleadoId, dto.tareaId);

    await this.dataSource.transaction(async (manager) => {
      let stock = await manager.findOne(StockProducto, {
        where: { productoId: id },
        lock: { mode: 'pessimistic_write' },
      });

      if (!stock) {
        stock = manager.create(StockProducto, {
          productoId: id,
          cantidadBase: 0,
          cantidadLista: 0,
        });
      }

      const listaAnterior = Number(stock.cantidadLista);

      if (dto.cantidadBase !== undefined) stock.cantidadBase = dto.cantidadBase;
      if (dto.cantidadLista !== undefined) stock.cantidadLista = dto.cantidadLista;

      await manager.save(stock);

      const incrementoLista = Number(stock.cantidadLista) - listaAnterior;
      if (registrarTrabajo && incrementoLista > 0) {
        await this.registrarProduccion(manager, {
          empleadoId: dto.empleadoId as number,
          tareaId: dto.tareaId as number,
          productoId: id,
          cantidad: incrementoLista,
          observaciones: 'Incremento de stock listo',
        });
      }
    });

    const actualizado = await this.obtener(id);
    await this.verificarStockMinimo(actualizado);
    return actualizado;
  }

  async eliminar(id: number): Promise<{ mensaje: string }> {
    const producto = await this.obtener(id);
    producto.activo = false;
    await this.productoRepo.save(producto);
    return { mensaje: 'Producto eliminado logicamente' };
  }

  private validarDatosProduccion(empleadoId?: number, tareaId?: number): boolean {
    if ((empleadoId === undefined) !== (tareaId === undefined)) {
      throw new BadRequestException(
        'Debes indicar el empleado y la tarea para registrar la produccion',
      );
    }

    return empleadoId !== undefined && tareaId !== undefined;
  }

  private async registrarProduccion(
    manager: EntityManager,
    datos: {
      empleadoId: number;
      tareaId: number;
      productoId: number;
      cantidad: number;
      observaciones: string;
    },
  ): Promise<void> {
    const cantidad = Math.round(Number(datos.cantidad));
    if (cantidad <= 0) return;

    await this.registroTrabajoService.registrarConManager(manager, {
      empleadoId: datos.empleadoId,
      tareaId: datos.tareaId,
      productoId: datos.productoId,
      cantidad,
      observaciones: datos.observaciones,
    });
  }

  private async verificarStockMinimo(producto: Producto): Promise<void> {
    if (!producto.stock) return;

    const cantidadBase = Number(producto.stock.cantidadBase);
    const stockMinimo = Number(producto.stockMinimo);

    if (cantidadBase <= stockMinimo) {
      await this.alertasService.crearAlertaStockMinimo(
        producto.id,
        producto.nombre,
        cantidadBase,
        stockMinimo,
      );
    }
  }
}
