import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { RegistroTrabajo } from '../entities/registro-trabajo.entity';
import { Empleado } from '../entities/empleado.entity';
import { Usuario } from '../entities/usuario.entity';
import { Tarea } from '../entities/tarea.entity';
import { Pedido } from '../entities/pedido.entity';
import { Producto } from '../entities/producto.entity';
import { RolUsuario } from '../common/enums/rol.enum';
import { RegistrarTrabajoDto } from './dto/registrar-trabajo.dto';
import { ListarRegistroTrabajoDto } from './dto/listar-registro-trabajo.dto';

export interface DatosRegistroTrabajo {
  empleadoId?: number | null;
  usuarioId?: number | null;
  tareaId: number;
  pedidoId?: number | null;
  productoId?: number | null;
  cantidad: number;
  montoComision?: number;
  fecha?: string;
  observaciones?: string | null;
}

@Injectable()
export class RegistroTrabajoService {
  constructor(
    @InjectRepository(RegistroTrabajo)
    private readonly registrosRepository: Repository<RegistroTrabajo>,
    private readonly dataSource: DataSource,
  ) {}

  async listar(dto: ListarRegistroTrabajoDto = {}): Promise<RegistroTrabajo[]> {
    const qb = this.registrosRepository
      .createQueryBuilder('registro')
      .leftJoinAndSelect('registro.empleado', 'empleado')
      .leftJoinAndSelect('registro.usuario', 'usuario')
      .leftJoinAndSelect('registro.tarea', 'tarea')
      .leftJoinAndSelect('registro.pedido', 'pedido')
      .leftJoinAndSelect('pedido.cliente', 'pedidoCliente')
      .leftJoinAndSelect('registro.producto', 'producto')
      .where('registro.activo = true');

    if (dto.empleadoId !== undefined) {
      qb.andWhere('registro.empleado_id = :empleadoId', { empleadoId: dto.empleadoId });
    }

    if (dto.usuarioId !== undefined) {
      qb.andWhere('registro.usuario_id = :usuarioId', { usuarioId: dto.usuarioId });
    }

    if (dto.tareaId !== undefined) {
      qb.andWhere('registro.tarea_id = :tareaId', { tareaId: dto.tareaId });
    }

    if (dto.pedidoId !== undefined) {
      qb.andWhere('registro.pedido_id = :pedidoId', { pedidoId: dto.pedidoId });
    }

    if (dto.productoId !== undefined) {
      qb.andWhere('registro.producto_id = :productoId', { productoId: dto.productoId });
    }

    if (dto.desde) {
      qb.andWhere('registro.fecha >= :desde', { desde: dto.desde });
    }

    if (dto.hasta) {
      qb.andWhere('registro.fecha <= :hasta', { hasta: dto.hasta });
    }

    return qb
      .orderBy('registro.fecha', 'DESC')
      .addOrderBy('registro.id', 'DESC')
      .getMany();
  }

  async registrar(dto: RegistrarTrabajoDto): Promise<RegistroTrabajo> {
    return this.dataSource.transaction((manager) => this.registrarConManager(manager, dto));
  }

  async registrarConManager(
    manager: EntityManager,
    datos: DatosRegistroTrabajo,
  ): Promise<RegistroTrabajo> {
    const empleadoId = datos.empleadoId ?? null;
    const usuarioId = datos.usuarioId ?? null;

    if ((empleadoId === null) === (usuarioId === null)) {
      throw new BadRequestException(
        'Debes indicar un empleado o un usuario de ventas/delivery, pero no ambos',
      );
    }

    if (!Number.isInteger(datos.cantidad) || datos.cantidad <= 0) {
      throw new BadRequestException('La cantidad debe ser un numero entero mayor a cero');
    }

    const tarea = await manager.findOne(Tarea, { where: { id: datos.tareaId } });
    if (!tarea) throw new NotFoundException('Tarea no encontrada');
    if (!tarea.activo) throw new BadRequestException('La tarea esta inactiva');

    if (empleadoId !== null) {
      const empleado = await manager.findOne(Empleado, { where: { id: empleadoId } });
      if (!empleado) throw new NotFoundException('Empleado no encontrado');
      if (!empleado.activo) throw new BadRequestException('El empleado esta inactivo');
    }

    if (usuarioId !== null) {
      const usuario = await manager.findOne(Usuario, { where: { id: usuarioId } });
      if (!usuario) throw new NotFoundException('Usuario no encontrado');
      if (usuario.rol !== RolUsuario.VENTAS_DELIVERY) {
        throw new BadRequestException('Solo los usuarios de ventas/delivery pueden recibir comisiones');
      }
      if (!usuario.activo) throw new BadRequestException('El usuario esta inactivo');
    }

    if (datos.pedidoId !== undefined && datos.pedidoId !== null) {
      const pedido = await manager.findOne(Pedido, { where: { id: datos.pedidoId } });
      if (!pedido) throw new NotFoundException('Pedido no encontrado');
    }

    if (datos.productoId !== undefined && datos.productoId !== null) {
      const producto = await manager.findOne(Producto, { where: { id: datos.productoId } });
      if (!producto) throw new NotFoundException('Producto no encontrado');
    }

    const monto =
      datos.montoComision !== undefined
        ? Number(datos.montoComision)
        : Number(tarea.tarifaUnitaria) * datos.cantidad;

    if (!Number.isFinite(monto) || monto < 0) {
      throw new BadRequestException('El monto de la comision no es valido');
    }

    const registro = manager.create(RegistroTrabajo, {
      empleadoId,
      usuarioId,
      tareaId: datos.tareaId,
      pedidoId: datos.pedidoId ?? null,
      productoId: datos.productoId ?? null,
      cantidad: datos.cantidad,
      montoComision: Math.round(monto * 100) / 100,
      fecha: datos.fecha ?? new Date().toISOString().slice(0, 10),
      observaciones: datos.observaciones?.trim() || null,
      activo: true,
    });

    return manager.save(registro);
  }
}
