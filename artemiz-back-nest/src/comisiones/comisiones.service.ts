import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import { Comision } from '../entities/comision.entity';
import { RegistroTrabajo } from '../entities/registro-trabajo.entity';
import { Empleado } from '../entities/empleado.entity';
import { Usuario } from '../entities/usuario.entity';
import { RolUsuario } from '../common/enums/rol.enum';
import { TipoMovimientoComision } from './enums/tipo-movimiento-comision.enum';
import { FiltrosComisionDto } from './dto/filtros-comision.dto';
import { LiquidarComisionDto } from './dto/liquidar-comision.dto';
import { AjusteComisionDto } from './dto/ajuste-comision.dto';

export interface ResumenComision {
  tipo: 'empleado' | 'usuario';
  id: number;
  nombre: string;
  categoria: string | null;
  rol: RolUsuario | null;
  username: string | null;
  activo: boolean;
  devengado: number;
  liquidado: number;
  ajusteSuma: number;
  ajusteResta: number;
  saldo: number;
  trabajosPendientes: number;
}

export type TrabajoConEstado = RegistroTrabajo & { liquidado: boolean };

interface Acumulado {
  devengado: number;
  liquidado: number;
  ajusteSuma: number;
  ajusteResta: number;
  trabajosPendientes: number;
}

@Injectable()
export class ComisionesService {
  constructor(
    @InjectRepository(Comision)
    private readonly comisionesRepository: Repository<Comision>,
    @InjectRepository(RegistroTrabajo)
    private readonly registrosRepository: Repository<RegistroTrabajo>,
    @InjectRepository(Empleado)
    private readonly empleadosRepository: Repository<Empleado>,
    @InjectRepository(Usuario)
    private readonly usuariosRepository: Repository<Usuario>,
    private readonly dataSource: DataSource,
  ) {}

  async resumen(filtros: FiltrosComisionDto = {}): Promise<ResumenComision[]> {
    const [empleados, usuarios, registros, movimientos] = await Promise.all([
      this.empleadosRepository.find({ order: { nombre: 'ASC' } }),
      this.usuariosRepository.find({
        where: { rol: RolUsuario.VENTAS_DELIVERY },
        order: { activo: 'DESC', nombreCompleto: 'ASC' },
      }),
      this.consultarRegistros(filtros).getMany(),
      this.consultarMovimientos(filtros).getMany(),
    ]);

    const acumulados = new Map<string, Acumulado>();
    const obtenerAcumulado = (clave: string): Acumulado => {
      let acumulado = acumulados.get(clave);
      if (!acumulado) {
        acumulado = {
          devengado: 0,
          liquidado: 0,
          ajusteSuma: 0,
          ajusteResta: 0,
          trabajosPendientes: 0,
        };
        acumulados.set(clave, acumulado);
      }
      return acumulado;
    };

    const idsLiquidados = new Set<number>();
    for (const movimiento of movimientos) {
      const clave = this.claveTrabajador(movimiento.empleadoId, movimiento.usuarioId);
      const acumulado = obtenerAcumulado(clave);
      const monto = Number(movimiento.monto);

      if (movimiento.tipoMovimiento === TipoMovimientoComision.LIQUIDACION) {
        acumulado.liquidado += monto;
        if (movimiento.registroTrabajoId) idsLiquidados.add(movimiento.registroTrabajoId);
      } else if (movimiento.tipoMovimiento === TipoMovimientoComision.AJUSTE_SUMA) {
        acumulado.ajusteSuma += monto;
      } else if (movimiento.tipoMovimiento === TipoMovimientoComision.AJUSTE_RESTA) {
        acumulado.ajusteResta += monto;
      }
    }

    for (const registro of registros) {
      const clave = this.claveTrabajador(registro.empleadoId, registro.usuarioId);
      const acumulado = obtenerAcumulado(clave);
      acumulado.devengado += Number(registro.montoComision);
      if (!idsLiquidados.has(registro.id)) {
        acumulado.trabajosPendientes += 1;
      }
    }

    const filas: ResumenComision[] = [];

    for (const empleado of empleados) {
      const acumulado = acumulados.get(`emp:${empleado.id}`);
      filas.push(
        this.construirResumen(
          'empleado',
          empleado.id,
          empleado.nombre,
          empleado.categoria,
          null,
          null,
          empleado.activo,
          acumulado,
        ),
      );
    }

    for (const usuario of usuarios) {
      const acumulado = acumulados.get(`usr:${usuario.id}`);
      filas.push(
        this.construirResumen(
          'usuario',
          usuario.id,
          usuario.nombreCompleto,
          null,
          usuario.rol,
          usuario.username,
          usuario.activo,
          acumulado,
        ),
      );
    }

    return filas
      .filter((fila) => {
        if (filtros.empleadoId !== undefined && fila.tipo === 'empleado') {
          return fila.id === filtros.empleadoId;
        }
        if (filtros.usuarioId !== undefined && fila.tipo === 'usuario') {
          return fila.id === filtros.usuarioId;
        }
        if (filtros.empleadoId !== undefined || filtros.usuarioId !== undefined) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (b.saldo !== a.saldo) return b.saldo - a.saldo;
        return a.nombre.localeCompare(b.nombre);
      });
  }

  async listarTrabajos(filtros: FiltrosComisionDto = {}): Promise<TrabajoConEstado[]> {
    const [registros, liquidados] = await Promise.all([
      this.consultarRegistros(filtros).getMany(),
      this.comisionesRepository
        .createQueryBuilder('comision')
        .select('comision.registro_trabajo_id', 'registroTrabajoId')
        .where('comision.registro_trabajo_id IS NOT NULL')
        .andWhere('comision.tipo_movimiento = :tipo', {
          tipo: TipoMovimientoComision.LIQUIDACION,
        })
        .andWhere('comision.activo = true')
        .getRawMany<{ registroTrabajoId: number }>(),
    ]);

    const idsLiquidados = new Set(liquidados.map((fila) => Number(fila.registroTrabajoId)));

    return registros.map((registro) =>
      Object.assign(registro, { liquidado: idsLiquidados.has(registro.id) }),
    );
  }

  async listarMovimientos(filtros: FiltrosComisionDto = {}): Promise<Comision[]> {
    return this.consultarMovimientos(filtros)
      .orderBy('comision.fecha', 'DESC')
      .addOrderBy('comision.id', 'DESC')
      .getMany();
  }

  async liquidar(dto: LiquidarComisionDto, creadoPor?: number) {
    return this.dataSource.transaction(async (manager) => {
      let empleadoId = dto.empleadoId;
      let usuarioId = dto.usuarioId;

      if (dto.registroTrabajoIds && dto.registroTrabajoIds.length > 0) {
        const seleccionados = await manager.find(RegistroTrabajo, {
          where: { id: In(dto.registroTrabajoIds), activo: true },
        });

        if (seleccionados.length !== new Set(dto.registroTrabajoIds).size) {
          throw new NotFoundException('Algunos trabajos seleccionados no existen');
        }

        const trabajadores = new Set(
          seleccionados.map((registro) =>
            this.claveTrabajador(registro.empleadoId, registro.usuarioId),
          ),
        );

        if (trabajadores.size !== 1) {
          throw new BadRequestException(
            'Todos los trabajos seleccionados deben pertenecer al mismo trabajador',
          );
        }

        const primero = seleccionados[0];
        if (empleadoId !== undefined && primero.empleadoId !== empleadoId) {
          throw new BadRequestException('El empleado no coincide con los trabajos seleccionados');
        }
        if (usuarioId !== undefined && primero.usuarioId !== usuarioId) {
          throw new BadRequestException('El usuario no coincide con los trabajos seleccionados');
        }

        empleadoId = primero.empleadoId ?? undefined;
        usuarioId = primero.usuarioId ?? undefined;
      }

      if ((empleadoId === undefined) === (usuarioId === undefined)) {
        throw new BadRequestException(
          'Debes indicar un empleado o un usuario de ventas/delivery para liquidar',
        );
      }

      const pendientes = await this.buscarPendientes(
        manager,
        { empleadoId, usuarioId },
        dto.registroTrabajoIds,
      );

      if (pendientes.length === 0) {
        throw new BadRequestException(
          'No hay trabajos pendientes de liquidar para este trabajador',
        );
      }

      const movimientos = pendientes.map((registro) =>
        manager.create(Comision, {
          empleadoId: registro.empleadoId,
          usuarioId: registro.usuarioId,
          registroTrabajoId: registro.id,
          tipoMovimiento: TipoMovimientoComision.LIQUIDACION,
          monto: Number(registro.montoComision),
          observacion: dto.observacion?.trim() || `Liquidacion del trabajo #${registro.id}`,
          creadoPor: creadoPor ?? null,
          activo: true,
        }),
      );

      const guardados = await manager.save(movimientos);
      const total = guardados.reduce((suma, movimiento) => suma + Number(movimiento.monto), 0);

      return {
        empleadoId: empleadoId ?? null,
        usuarioId: usuarioId ?? null,
        cantidadTrabajos: guardados.length,
        total: this.redondear(total),
        movimientos: guardados,
      };
    });
  }

  async ajuste(dto: AjusteComisionDto, creadoPor?: number): Promise<Comision> {
    if ((dto.empleadoId === undefined) === (dto.usuarioId === undefined)) {
      throw new BadRequestException('Debes indicar un empleado o un usuario de ventas/delivery');
    }

    if (
      dto.tipo !== TipoMovimientoComision.AJUSTE_SUMA &&
      dto.tipo !== TipoMovimientoComision.AJUSTE_RESTA
    ) {
      throw new BadRequestException('El tipo de ajuste debe ser ajuste_suma o ajuste_resta');
    }

    if (dto.empleadoId !== undefined) {
      const empleado = await this.empleadosRepository.findOne({
        where: { id: dto.empleadoId },
      });
      if (!empleado) throw new NotFoundException('Empleado no encontrado');
    }

    if (dto.usuarioId !== undefined) {
      const usuario = await this.usuariosRepository.findOne({
        where: { id: dto.usuarioId },
      });
      if (!usuario) throw new NotFoundException('Usuario no encontrado');
      if (usuario.rol !== RolUsuario.VENTAS_DELIVERY) {
        throw new BadRequestException('El usuario no pertenece a ventas/delivery');
      }
    }

    const comision = this.comisionesRepository.create({
      empleadoId: dto.empleadoId ?? null,
      usuarioId: dto.usuarioId ?? null,
      registroTrabajoId: null,
      tipoMovimiento: dto.tipo,
      monto: this.redondear(dto.monto),
      observacion: dto.observacion?.trim() || null,
      creadoPor: creadoPor ?? null,
      activo: true,
    });

    return this.comisionesRepository.save(comision);
  }

  private consultarRegistros(filtros: FiltrosComisionDto) {
    const qb = this.registrosRepository
      .createQueryBuilder('registro')
      .leftJoinAndSelect('registro.empleado', 'empleado')
      .leftJoinAndSelect('registro.usuario', 'usuario')
      .leftJoinAndSelect('registro.tarea', 'tarea')
      .leftJoinAndSelect('registro.pedido', 'pedido')
      .leftJoinAndSelect('pedido.cliente', 'pedidoCliente')
      .leftJoinAndSelect('registro.producto', 'producto')
      .where('registro.activo = true');

    if (filtros.empleadoId !== undefined) {
      qb.andWhere('registro.empleado_id = :empleadoId', { empleadoId: filtros.empleadoId });
    }

    if (filtros.usuarioId !== undefined) {
      qb.andWhere('registro.usuario_id = :usuarioId', { usuarioId: filtros.usuarioId });
    }

    if (filtros.desde) {
      qb.andWhere('registro.fecha >= :desde', { desde: filtros.desde });
    }

    if (filtros.hasta) {
      qb.andWhere('registro.fecha <= :hasta', { hasta: filtros.hasta });
    }

    return qb.orderBy('registro.fecha', 'DESC').addOrderBy('registro.id', 'DESC');
  }

  private consultarMovimientos(filtros: FiltrosComisionDto) {
    const qb = this.comisionesRepository
      .createQueryBuilder('comision')
      .leftJoinAndSelect('comision.empleado', 'empleado')
      .leftJoinAndSelect('comision.usuario', 'usuario')
      .leftJoinAndSelect('comision.registroTrabajo', 'registroTrabajo')
      .leftJoinAndSelect('registroTrabajo.tarea', 'tarea')
      .where('comision.activo = true');

    if (filtros.empleadoId !== undefined) {
      qb.andWhere('comision.empleado_id = :empleadoId', { empleadoId: filtros.empleadoId });
    }

    if (filtros.usuarioId !== undefined) {
      qb.andWhere('comision.usuario_id = :usuarioId', { usuarioId: filtros.usuarioId });
    }

    if (filtros.desde) {
      qb.andWhere('comision.fecha::date >= :desde', { desde: filtros.desde });
    }

    if (filtros.hasta) {
      qb.andWhere('comision.fecha::date <= :hasta', { hasta: filtros.hasta });
    }

    return qb;
  }

  private async buscarPendientes(
    manager: EntityManager,
    trabajador: { empleadoId?: number; usuarioId?: number },
    registroTrabajoIds?: number[],
  ): Promise<RegistroTrabajo[]> {
    const qb = manager
      .getRepository(RegistroTrabajo)
      .createQueryBuilder('registro')
      .where('registro.activo = true')
      .setLock('pessimistic_write');

    if (trabajador.empleadoId !== undefined) {
      qb.andWhere('registro.empleado_id = :empleadoId', { empleadoId: trabajador.empleadoId });
    } else if (trabajador.usuarioId !== undefined) {
      qb.andWhere('registro.usuario_id = :usuarioId', { usuarioId: trabajador.usuarioId });
    }

    if (registroTrabajoIds && registroTrabajoIds.length > 0) {
      qb.andWhere('registro.id IN (:...registroTrabajoIds)', { registroTrabajoIds });
    }

    const registros = await qb.orderBy('registro.id', 'ASC').getMany();
    if (registros.length === 0) return [];

    const ids = registros.map((registro) => registro.id);
    const liquidados = await manager
      .getRepository(Comision)
      .createQueryBuilder('comision')
      .select('comision.registro_trabajo_id', 'registroTrabajoId')
      .where('comision.registro_trabajo_id IN (:...ids)', { ids })
      .andWhere('comision.tipo_movimiento = :tipo', {
        tipo: TipoMovimientoComision.LIQUIDACION,
      })
      .andWhere('comision.activo = true')
      .getRawMany<{ registroTrabajoId: number }>();

    const idsLiquidados = new Set(liquidados.map((fila) => Number(fila.registroTrabajoId)));
    return registros.filter((registro) => !idsLiquidados.has(registro.id));
  }

  private construirResumen(
    tipo: 'empleado' | 'usuario',
    id: number,
    nombre: string,
    categoria: string | null,
    rol: RolUsuario | null,
    username: string | null,
    activo: boolean,
    acumulado?: Acumulado,
  ): ResumenComision {
    const datos = acumulado ?? {
      devengado: 0,
      liquidado: 0,
      ajusteSuma: 0,
      ajusteResta: 0,
      trabajosPendientes: 0,
    };

    return {
      tipo,
      id,
      nombre,
      categoria,
      rol,
      username,
      activo,
      devengado: this.redondear(datos.devengado),
      liquidado: this.redondear(datos.liquidado),
      ajusteSuma: this.redondear(datos.ajusteSuma),
      ajusteResta: this.redondear(datos.ajusteResta),
      saldo: this.redondear(
        datos.devengado - datos.liquidado + datos.ajusteSuma - datos.ajusteResta,
      ),
      trabajosPendientes: datos.trabajosPendientes,
    };
  }

  private claveTrabajador(
    empleadoId: number | null | undefined,
    usuarioId: number | null | undefined,
  ): string {
    return empleadoId ? `emp:${empleadoId}` : `usr:${usuarioId ?? 0}`;
  }

  private redondear(valor: number): number {
    return Math.round(valor * 100) / 100;
  }
}
