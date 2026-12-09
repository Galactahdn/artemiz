import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, FindOptionsWhere, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Empleado } from '../entities/empleado.entity';
import { Usuario } from '../entities/usuario.entity';
import { CategoriaProduccion } from '../common/enums/categoria-produccion.enum';
import { RolUsuario } from '../common/enums/rol.enum';
import { CrearEmpleadoDto } from './dto/crear-empleado.dto';
import { ActualizarEmpleadoDto } from './dto/actualizar-empleado.dto';
import { ListarEmpleadosDto } from './dto/listar-empleados.dto';
import {
  evaluarFuerzaPassword,
  NivelSeguridadPassword,
} from '../common/utils/password-strength.util';

@Injectable()
export class EmpleadosService {
  constructor(
    @InjectRepository(Empleado)
    private readonly empleadosRepository: Repository<Empleado>,
    @InjectRepository(Usuario)
    private readonly usuariosRepository: Repository<Usuario>,
    private readonly dataSource: DataSource,
  ) {}

  async listar(dto: ListarEmpleadosDto = {}): Promise<Empleado[]> {
    const where: FindOptionsWhere<Empleado> = {};

    if (dto.activo !== undefined) {
      where.activo = dto.activo;
    } else if (!dto.incluirInactivos) {
      where.activo = true;
    }

    if (dto.categoria) {
      where.categoria = dto.categoria;
    }

    return this.empleadosRepository.find({
      where,
      relations: { usuario: true },
      order: { activo: 'DESC', nombre: 'ASC' },
    });
  }

  async listarPersonal(): Promise<{
    empleados: Empleado[];
    usuarios: Array<{
      id: number;
      nombre: string;
      username: string;
      rol: RolUsuario;
      activo: boolean;
    }>;
  }> {
    const [empleados, usuarios] = await Promise.all([
      this.empleadosRepository.find({
        relations: { usuario: true },
        order: { activo: 'DESC', nombre: 'ASC' },
      }),
      this.usuariosRepository.find({
        where: { rol: RolUsuario.VENTAS_DELIVERY, activo: true },
        order: { nombreCompleto: 'ASC' },
      }),
    ]);

    return {
      empleados,
      usuarios: usuarios.map((usuario) => ({
        id: usuario.id,
        nombre: usuario.nombreCompleto,
        username: usuario.username,
        rol: usuario.rol,
        activo: usuario.activo,
      })),
    };
  }

  async obtener(id: number): Promise<Empleado> {
    const empleado = await this.empleadosRepository.findOne({
      where: { id },
      relations: { usuario: true },
    });
    if (!empleado) throw new NotFoundException('Empleado no encontrado');
    return empleado;
  }

  async crear(dto: CrearEmpleadoDto): Promise<Empleado> {
    const requiereUsuario = this.categoriaConUsuario(dto.categoria);

    if (requiereUsuario && !dto.usuario) {
      throw new BadRequestException(
        'Los empleados de logistica y ventas / delivery deben tener un usuario de acceso',
      );
    }

    if (!requiereUsuario && dto.usuario) {
      throw new BadRequestException(
        'Solo los empleados de logistica y ventas / delivery pueden tener usuario',
      );
    }

    return this.dataSource.transaction(async (manager) => {
      let usuarioId: number | null = null;

      if (dto.usuario) {
        const usuario = await this.crearUsuarioEmpleado(
          manager,
          dto.nombre,
          dto.categoria,
          dto.usuario.username,
          dto.usuario.email,
          dto.usuario.password,
        );
        usuarioId = usuario.id;
      }

      const empleado = manager.create(Empleado, {
        nombre: dto.nombre.trim(),
        telefono: dto.telefono?.trim() || null,
        numeroDocumento: dto.numeroDocumento?.trim() || null,
        categoria: dto.categoria,
        usuarioId,
        activo: dto.activo ?? true,
      });

      const guardado = await manager.save(empleado);
      const resultado = await manager.findOne(Empleado, {
        where: { id: guardado.id },
        relations: { usuario: true },
      });

      return resultado as Empleado;
    });
  }

  async actualizar(id: number, dto: ActualizarEmpleadoDto): Promise<Empleado> {
    const empleado = await this.obtener(id);
    const categoriaFinal = dto.categoria ?? empleado.categoria;

    if (empleado.usuarioId && !this.categoriaConUsuario(categoriaFinal)) {
      throw new BadRequestException(
        'No se puede cambiar a una categoria de taller un empleado que tiene usuario vinculado',
      );
    }

    if (!empleado.usuarioId && this.categoriaConUsuario(categoriaFinal)) {
      throw new BadRequestException(
        'Para asignar logistica o ventas / delivery cree un nuevo empleado con su usuario de acceso',
      );
    }

    await this.dataSource.transaction(async (manager) => {
      if (dto.nombre !== undefined) empleado.nombre = dto.nombre.trim();
      if (dto.telefono !== undefined) empleado.telefono = dto.telefono?.trim() || null;
      if (dto.numeroDocumento !== undefined) {
        empleado.numeroDocumento = dto.numeroDocumento?.trim() || null;
      }
      if (dto.categoria !== undefined) empleado.categoria = dto.categoria;
      if (dto.activo !== undefined) empleado.activo = dto.activo;

      await manager.save(empleado);

      if (empleado.usuarioId) {
        const usuario = await manager.findOne(Usuario, { where: { id: empleado.usuarioId } });
        if (usuario) {
          usuario.nombreCompleto = empleado.nombre;
          usuario.activo = empleado.activo;
          usuario.rol = this.rolParaCategoria(empleado.categoria) ?? usuario.rol;
          await manager.save(usuario);
        }
      }
    });

    return this.obtener(id);
  }

  async eliminar(id: number): Promise<{ mensaje: string }> {
    const empleado = await this.obtener(id);

    await this.dataSource.transaction(async (manager) => {
      empleado.activo = false;
      await manager.save(empleado);

      if (empleado.usuarioId) {
        const usuario = await manager.findOne(Usuario, { where: { id: empleado.usuarioId } });
        if (usuario) {
          usuario.activo = false;
          await manager.save(usuario);
        }
      }
    });

    return { mensaje: 'Empleado desactivado correctamente' };
  }

  private categoriaConUsuario(categoria: CategoriaProduccion): boolean {
    return (
      categoria === CategoriaProduccion.LOGISTICA ||
      categoria === CategoriaProduccion.VENTAS_DELIVERY
    );
  }

  private rolParaCategoria(categoria: CategoriaProduccion): RolUsuario | null {
    if (categoria === CategoriaProduccion.LOGISTICA) return RolUsuario.LOGISTICA;
    if (categoria === CategoriaProduccion.VENTAS_DELIVERY) return RolUsuario.VENTAS_DELIVERY;
    return null;
  }

  private async crearUsuarioEmpleado(
    manager: EntityManager,
    nombreCompleto: string,
    categoria: CategoriaProduccion,
    username: string,
    email: string | undefined,
    password: string,
  ): Promise<Usuario> {
    const usernameNormalizado = username.trim();
    const emailNormalizado = email?.trim().toLowerCase() || null;

    const usuarioExistente = await manager.findOne(Usuario, {
      where: { username: usernameNormalizado },
    });
    if (usuarioExistente) {
      throw new BadRequestException('El nombre de usuario ya esta en uso');
    }

    if (emailNormalizado) {
      const emailExistente = await manager.findOne(Usuario, {
        where: { email: emailNormalizado },
      });
      if (emailExistente) {
        throw new BadRequestException('El correo ya esta registrado');
      }
    }

    const rol = this.rolParaCategoria(categoria);
    if (!rol) {
      throw new BadRequestException('La categoria seleccionada no permite crear un usuario');
    }

    if (evaluarFuerzaPassword(password) === NivelSeguridadPassword.DEBIL) {
      throw new BadRequestException(
        'La contrasena es demasiado debil. Use al menos 8 caracteres, mayusculas, minusculas y numeros.',
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const usuario = manager.create(Usuario, {
      nombreCompleto: nombreCompleto.trim(),
      username: usernameNormalizado,
      email: emailNormalizado,
      passwordHash,
      rol,
      activo: true,
    });

    return manager.save(usuario);
  }
}
