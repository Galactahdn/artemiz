import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { Pedido } from '../entities/pedido.entity';
import { DetallePedido } from '../entities/detalle-pedido.entity';
import { Cliente } from '../entities/cliente.entity';
import { Producto } from '../entities/producto.entity';
import { StockProducto } from '../entities/stock-producto.entity';
import { EstadoPedido, obtenerSiguienteEstado } from './enums/estado-pedido.enum';
import { CreatePedidoDto } from './dto/create-pedido';
import { ListarPedidosDto } from './dto/listar-pedidos.dto';
import { UpdateEstadoPedidoDto } from './dto/update-estado-pedido.dto';
import { AlertasService } from '../alertas/alertas.service';
import { TipoAlerta } from '../alertas/enums/tipo-alerta.enum';
import { Tarea } from '../entities/tarea.entity';
import { Empleado } from '../entities/empleado.entity';
import { Usuario } from '../entities/usuario.entity';
import { RegistroTrabajo } from '../entities/registro-trabajo.entity';
import { RegistroTrabajoService } from '../registro-trabajo/registro-trabajo.service';
import { CategoriaTarea } from '../common/enums/categoria-tarea.enum';
import { RolUsuario } from '../common/enums/rol.enum';
import { UsuarioAutenticado } from '../common/decorators/usuario-actual.decorator';

@Injectable()
export class PedidosService {
  constructor(
    @InjectRepository(Pedido)
    private readonly pedidosRepository: Repository<Pedido>,
    private readonly dataSource: DataSource,
    private readonly alertasService: AlertasService,
    private readonly registroTrabajoService: RegistroTrabajoService,
  ) {}

  async crear(dto: CreatePedidoDto, usuarioId?: number): Promise<Pedido> {
    const tieneCliente = dto.clienteId !== undefined && dto.clienteId !== null;
    const tieneClienteNuevo = Boolean(dto.clienteNuevo);

    if (tieneCliente === tieneClienteNuevo) {
      throw new BadRequestException('Debe indicar un cliente existente o un cliente nuevo, no ambos');
    }

    const esDelivery = this.esDelivery(dto.ubicacionEntrega);

    return this.dataSource.transaction(async (manager) => {
      const cliente = await this.resolverCliente(manager, dto);
      const productosCache = new Map<number, Producto>();
      let total = 0;

      for (const item of dto.items) {
        const producto = await this.obtenerProductoActivo(manager, item.productoId, productosCache);
        total += Number(producto.precioVenta) * item.cantidad;
      }

      const pedido = manager.create(Pedido, {
        clienteId: cliente.id,
        usuarioId: usuarioId ?? null,
        estado: EstadoPedido.PENDIENTE,
        fechaEntregaEstimada: dto.fechaEntregaEstimada ?? null,
        ubicacionEntrega: dto.ubicacionEntrega?.trim() || null,
        direccionEntrega: esDelivery ? dto.direccionEntrega?.trim() || null : null,
        comisionEntrega: esDelivery ? Number(dto.comisionEntrega ?? 0) : 0,
        deliveryEspecial: dto.deliveryEspecial ?? false,
        total,
      });

      const pedidoGuardado = await manager.save(pedido);

      for (const item of dto.items) {
        const producto = productosCache.get(item.productoId) as Producto;
        const detalle = manager.create(DetallePedido, {
          pedidoId: pedidoGuardado.id,
          productoId: item.productoId,
          cantidad: item.cantidad,
          precioUnitario: producto.precioVenta,
        });
        await manager.save(detalle);
      }

      await this.alertasService.crear(
        TipoAlerta.PEDIDO,
        pedidoGuardado.id,
        `Nuevo pedido #${pedidoGuardado.id} registrado para ${cliente.nombre}.`,
        manager,
      );

      if (pedidoGuardado.deliveryEspecial) {
        await this.alertasService.crear(
          TipoAlerta.PEDIDO,
          pedidoGuardado.id,
          `El pedido #${pedidoGuardado.id} requiere delivery especial. Ubicacion: ${pedidoGuardado.ubicacionEntrega ?? 'sin especificar'}.`,
          manager,
        );
      }

      return (await manager.findOne(Pedido, {
        where: { id: pedidoGuardado.id },
        relations: { detalles: { producto: true }, cliente: true },
      })) as Pedido;
    });
  }

  async listar(dto: ListarPedidosDto = {}): Promise<Pedido[]> {
    const qb = this.pedidosRepository
      .createQueryBuilder('pedido')
      .leftJoinAndSelect('pedido.cliente', 'cliente')
      .leftJoinAndSelect('pedido.detalles', 'detalle')
      .leftJoinAndSelect('detalle.producto', 'producto')
      .where('pedido.activo = true')
      .andWhere('pedido.estado != :entregado', { entregado: EstadoPedido.ENTREGADO });

    if (dto.estado) {
      qb.andWhere('pedido.estado = :estado', { estado: dto.estado });
    }

    if (dto.desde) {
      qb.andWhere('pedido.fechaPedido::date >= :desde', { desde: dto.desde });
    }

    if (dto.hasta) {
      qb.andWhere('pedido.fechaPedido::date <= :hasta', { hasta: dto.hasta });
    }

    if (dto.buscar?.trim()) {
      const buscar = `%${dto.buscar.trim()}%`;
      qb.andWhere(
        '(cliente.nombre ILIKE :buscar OR CAST(pedido.id AS TEXT) ILIKE :buscar OR pedido.ubicacionEntrega ILIKE :buscar)',
        { buscar },
      );
    }

    return qb.orderBy('pedido.fechaPedido', 'DESC').getMany();
  }

  async listarEntregas(): Promise<Pedido[]> {
    return this.pedidosRepository.find({
      where: { estado: EstadoPedido.LISTO_PARA_ENTREGA, activo: true },
      relations: { detalles: { producto: true }, cliente: true },
      order: { fechaListoEntrega: 'ASC', fechaPedido: 'ASC' },
    });
  }

  async listarHistorial(dto: ListarPedidosDto = {}): Promise<Pedido[]> {
    const qb = this.pedidosRepository
      .createQueryBuilder('pedido')
      .leftJoinAndSelect('pedido.cliente', 'cliente')
      .leftJoinAndSelect('pedido.detalles', 'detalle')
      .leftJoinAndSelect('detalle.producto', 'producto')
      .where('pedido.activo = true')
      .andWhere('pedido.estado = :estado', { estado: EstadoPedido.ENTREGADO });

    if (dto.desde) {
      qb.andWhere('pedido.fechaEntregado::date >= :desde', { desde: dto.desde });
    }

    if (dto.hasta) {
      qb.andWhere('pedido.fechaEntregado::date <= :hasta', { hasta: dto.hasta });
    }

    if (dto.buscar?.trim()) {
      const buscar = `%${dto.buscar.trim()}%`;
      qb.andWhere(
        '(cliente.nombre ILIKE :buscar OR CAST(pedido.id AS TEXT) ILIKE :buscar OR pedido.ubicacionEntrega ILIKE :buscar)',
        { buscar },
      );
    }

    return qb.orderBy('pedido.fechaEntregado', 'DESC').getMany();
  }

  async obtener(id: number): Promise<Pedido> {
    const pedido = await this.pedidosRepository.findOne({
      where: { id, activo: true },
      relations: { detalles: { producto: true }, cliente: true },
    });
    if (!pedido) throw new NotFoundException('Pedido no encontrado');
    return pedido;
  }

  async actualizarEstado(
    id: number,
    dto: UpdateEstadoPedidoDto,
    actor?: UsuarioAutenticado,
  ): Promise<Pedido> {
    const nuevoEstado = dto.estado;

    return this.dataSource.transaction(async (manager) => {
      const pedido = await manager.findOne(Pedido, {
        where: { id, activo: true },
        lock: { mode: 'pessimistic_write' },
      });

      if (!pedido) throw new NotFoundException('Pedido no encontrado');

      const estadoActual = pedido.estado as EstadoPedido;
      const siguienteEstado = obtenerSiguienteEstado(estadoActual);

      if (!siguienteEstado) {
        throw new BadRequestException('El pedido ya fue entregado y no puede cambiar de estado');
      }

      if (nuevoEstado !== siguienteEstado) {
        throw new BadRequestException(
          `Transicion invalida. El pedido esta en "${estadoActual}" y el siguiente estado es "${siguienteEstado}".`,
        );
      }

      const detalles = await manager.find(DetallePedido, {
        where: { pedidoId: id, activo: true },
      });

      if (detalles.length === 0) {
        throw new BadRequestException('El pedido no tiene productos registrados');
      }

      const cantidadesPorProducto = new Map<number, number>();
      let cantidadTotal = 0;
      for (const detalle of detalles) {
        const acumulado = cantidadesPorProducto.get(detalle.productoId) ?? 0;
        cantidadesPorProducto.set(detalle.productoId, acumulado + detalle.cantidad);
        cantidadTotal += detalle.cantidad;
      }

      if (nuevoEstado === EstadoPedido.SUBLIMADO) {
        await this.registrarTrabajoProduccion(
          manager,
          pedido,
          dto,
          cantidadTotal,
          EstadoPedido.SUBLIMADO,
        );
        await this.trasladarBaseALista(manager, pedido.id, cantidadesPorProducto);
        pedido.fechaSublimado = new Date();
      }

      if (nuevoEstado === EstadoPedido.COSTURA) {
        await this.registrarTrabajoProduccion(
          manager,
          pedido,
          dto,
          cantidadTotal,
          EstadoPedido.COSTURA,
        );
      }

      if (nuevoEstado === EstadoPedido.LISTO_PARA_ENTREGA) {
        pedido.fechaListoEntrega = new Date();
      }

      if (nuevoEstado === EstadoPedido.ENTREGADO) {
        await this.descontarDeLista(manager, pedido.id, cantidadesPorProducto);
        pedido.fechaEntregado = new Date();
        await this.acreditarComisionEntrega(manager, pedido, actor);
      }

      pedido.estado = nuevoEstado;
      await manager.save(pedido);

      return (await manager.findOne(Pedido, {
        where: { id: pedido.id },
        relations: { detalles: { producto: true }, cliente: true },
      })) as Pedido;
    });
  }

  async eliminar(id: number): Promise<{ mensaje: string }> {
    const pedido = await this.obtener(id);
    const estadosPermitidos: EstadoPedido[] = [EstadoPedido.PENDIENTE, EstadoPedido.DISENO];

    if (!estadosPermitidos.includes(pedido.estado as EstadoPedido)) {
      throw new BadRequestException('Solo se pueden eliminar pedidos en estado Pendiente o Diseno');
    }

    pedido.activo = false;
    await this.pedidosRepository.save(pedido);
    return { mensaje: 'Pedido eliminado' };
  }

  private esDelivery(ubicacion?: string | null): boolean {
    return (ubicacion ?? '').trim().toLowerCase() === 'delivery';
  }

  private async registrarTrabajoProduccion(
    manager: EntityManager,
    pedido: Pedido,
    dto: UpdateEstadoPedidoDto,
    cantidadTotal: number,
    estado: EstadoPedido,
  ): Promise<void> {
    const categoria =
      estado === EstadoPedido.SUBLIMADO
        ? CategoriaTarea.SUBLIMADO
        : CategoriaTarea.COSTURA;

    if (typeof dto.usuarioId === 'number') {
      throw new BadRequestException(
        'Las etapas de taller deben asignarse a un empleado, no a un usuario de ventas/delivery',
      );
    }

    const empleadoId = dto.empleadoId;
    if (typeof empleadoId !== 'number') {
      throw new BadRequestException(
        `Debes seleccionar el empleado de ${categoria} que realizo la etapa ${estado}`,
      );
    }

    const tareaId = dto.tareaId;
    if (typeof tareaId !== 'number') {
      throw new BadRequestException(
        `Debes seleccionar la tarea de ${categoria} realizada en la etapa ${estado}`,
      );
    }

    const empleado = await manager.findOne(Empleado, {
      where: { id: empleadoId, activo: true },
    });
    if (!empleado) {
      throw new NotFoundException('Empleado no encontrado o inactivo');
    }
    if (String(empleado.categoria) !== String(categoria)) {
      throw new BadRequestException(
        `El empleado seleccionado no pertenece a la categoria ${categoria}`,
      );
    }

    const tarea = await manager.findOne(Tarea, {
      where: { id: tareaId, activo: true },
    });
    if (!tarea) {
      throw new NotFoundException('Tarea no encontrada o inactiva');
    }
    if (String(tarea.categoria) !== String(categoria)) {
      throw new BadRequestException(
        `La tarea seleccionada no pertenece a la categoria ${categoria}`,
      );
    }

    await this.registroTrabajoService.registrarConManager(manager, {
      empleadoId,
      usuarioId: null,
      tareaId,
      pedidoId: pedido.id,
      cantidad: Math.max(1, Math.round(cantidadTotal)),
      observaciones:
        dto.observaciones?.trim() ||
        `Trabajo de ${estado} del pedido #${pedido.id}`,
    });
  }

  private async acreditarComisionEntrega(
    manager: EntityManager,
    pedido: Pedido,
    actor?: UsuarioAutenticado,
  ): Promise<void> {
    if (!this.esDelivery(pedido.ubicacionEntrega)) return;

    const monto = Number(pedido.comisionEntrega);
    if (!Number.isFinite(monto) || monto <= 0) return;

    const tarea = await manager.findOne(Tarea, {
      where: { categoria: CategoriaTarea.DELIVERY, activo: true },
      order: { id: 'ASC' },
    });
    if (!tarea) return;

    const usuarioId = await this.resolverUsuarioDelivery(manager, pedido, actor);
    if (!usuarioId) return;

    const existente = await manager.findOne(RegistroTrabajo, {
      where: { pedidoId: pedido.id, tareaId: tarea.id, activo: true },
    });
    if (existente) return;

    await this.registroTrabajoService.registrarConManager(manager, {
      usuarioId,
      tareaId: tarea.id,
      pedidoId: pedido.id,
      cantidad: 1,
      montoComision: monto,
      observaciones: `Comision por entrega del pedido #${pedido.id}`,
    });
  }

  private async resolverUsuarioDelivery(
    manager: EntityManager,
    pedido: Pedido,
    actor?: UsuarioAutenticado,
  ): Promise<number | null> {
    if (pedido.usuarioId) {
      const creador = await manager.findOne(Usuario, {
        where: { id: pedido.usuarioId, rol: RolUsuario.VENTAS_DELIVERY, activo: true },
      });
      if (creador) return creador.id;
    }

    if (actor) {
      const actual = await manager.findOne(Usuario, {
        where: { id: actor.id, rol: RolUsuario.VENTAS_DELIVERY, activo: true },
      });
      if (actual) return actual.id;
    }

    const primero = await manager.findOne(Usuario, {
      where: { rol: RolUsuario.VENTAS_DELIVERY, activo: true },
      order: { id: 'ASC' },
    });

    return primero?.id ?? null;
  }

  private async resolverCliente(manager: EntityManager, dto: CreatePedidoDto): Promise<Cliente> {
    if (dto.clienteId) {
      const cliente = await manager.findOne(Cliente, {
        where: { id: dto.clienteId, activo: true },
      });
      if (!cliente) throw new NotFoundException('Cliente no encontrado o inactivo');
      return cliente;
    }

    const clienteNuevo = dto.clienteNuevo;
    if (!clienteNuevo) {
      throw new BadRequestException('Debe indicar un cliente existente o un cliente nuevo');
    }

    const cliente = manager.create(Cliente, {
      nombre: clienteNuevo.nombre.trim(),
      telefono: clienteNuevo.telefono?.trim() || null,
      direccion: clienteNuevo.direccion?.trim() || null,
    });

    return manager.save(cliente);
  }

  private async obtenerProductoActivo(
    manager: EntityManager,
    productoId: number,
    cache: Map<number, Producto>,
  ): Promise<Producto> {
    const existente = cache.get(productoId);
    if (existente) return existente;

    const producto = await manager.findOne(Producto, {
      where: { id: productoId, activo: true },
    });

    if (!producto) throw new NotFoundException(`Producto ${productoId} no encontrado`);
    cache.set(productoId, producto);
    return producto;
  }

  private async obtenerStockBloqueado(
    manager: EntityManager,
    productoId: number,
  ): Promise<StockProducto> {
    let stock = await manager.findOne(StockProducto, {
      where: { productoId },
      lock: { mode: 'pessimistic_write' },
    });

    if (!stock) {
      stock = manager.create(StockProducto, {
        productoId,
        cantidadBase: 0,
        cantidadLista: 0,
      });
      stock = await manager.save(stock);
    }

    return stock;
  }

  private async trasladarBaseALista(
    manager: EntityManager,
    pedidoId: number,
    cantidadesPorProducto: Map<number, number>,
  ): Promise<void> {
    for (const [productoId, requerido] of cantidadesPorProducto) {
      const producto = await manager.findOne(Producto, { where: { id: productoId } });
      const stock = await this.obtenerStockBloqueado(manager, productoId);
      const base = Number(stock.cantidadBase);
      const lista = Number(stock.cantidadLista);
      const movido = Math.min(base, requerido);

      stock.cantidadBase = base - movido;
      stock.cantidadLista = lista + movido;
      await manager.save(stock);

      if (movido < requerido) {
        await this.alertasService.crear(
          TipoAlerta.PEDIDO,
          pedidoId,
          `Stock base insuficiente para el pedido #${pedidoId}: producto "${producto?.nombre ?? productoId}", requerido ${requerido}, disponible ${base}. Se trasladaron ${movido}.`,
          manager,
        );
      }

      if (producto && Number(stock.cantidadBase) <= Number(producto.stockMinimo)) {
        await this.alertasService.crearAlertaStockMinimo(
          producto.id,
          producto.nombre,
          Number(stock.cantidadBase),
          Number(producto.stockMinimo),
          manager,
        );
      }
    }
  }

  private async descontarDeLista(
    manager: EntityManager,
    pedidoId: number,
    cantidadesPorProducto: Map<number, number>,
  ): Promise<void> {
    for (const [productoId, requerido] of cantidadesPorProducto) {
      const producto = await manager.findOne(Producto, { where: { id: productoId } });
      const stock = await this.obtenerStockBloqueado(manager, productoId);
      const lista = Number(stock.cantidadLista);
      const descontado = Math.min(lista, requerido);

      stock.cantidadLista = lista - descontado;
      await manager.save(stock);

      if (descontado < requerido) {
        await this.alertasService.crear(
          TipoAlerta.PEDIDO,
          pedidoId,
          `Stock listo insuficiente para el pedido #${pedidoId}: producto "${producto?.nombre ?? productoId}", requerido ${requerido}, disponible ${lista}. Se descontaron ${descontado}.`,
          manager,
        );
      }
    }
  }
}
