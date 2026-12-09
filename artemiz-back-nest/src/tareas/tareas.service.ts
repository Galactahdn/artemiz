import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { Tarea } from '../entities/tarea.entity';
import { CrearTareaDto } from './dto/crear-tarea.dto';
import { ActualizarTareaDto } from './dto/actualizar-tarea.dto';
import { ListarTareasDto } from './dto/listar-tareas.dto';

@Injectable()
export class TareasService {
  constructor(
    @InjectRepository(Tarea)
    private readonly tareasRepository: Repository<Tarea>,
  ) {}

  async listar(dto: ListarTareasDto = {}): Promise<Tarea[]> {
    const where: FindOptionsWhere<Tarea> = {};

    if (dto.activo !== undefined) {
      where.activo = dto.activo;
    } else if (!dto.incluirInactivos) {
      where.activo = true;
    }

    if (dto.categoria) {
      where.categoria = dto.categoria;
    }

    return this.tareasRepository.find({
      where,
      order: { activo: 'DESC', categoria: 'ASC', nombre: 'ASC' },
    });
  }

  async obtener(id: number): Promise<Tarea> {
    const tarea = await this.tareasRepository.findOne({ where: { id } });
    if (!tarea) throw new NotFoundException('Tarea no encontrada');
    return tarea;
  }

  async crear(dto: CrearTareaDto): Promise<Tarea> {
    const tarea = this.tareasRepository.create({
      nombre: dto.nombre.trim(),
      categoria: dto.categoria,
      tarifaUnitaria: dto.tarifaUnitaria,
      descripcion: dto.descripcion?.trim() || null,
      activo: dto.activo ?? true,
    });

    return this.tareasRepository.save(tarea);
  }

  async actualizar(id: number, dto: ActualizarTareaDto): Promise<Tarea> {
    const tarea = await this.obtener(id);

    if (dto.nombre !== undefined) tarea.nombre = dto.nombre.trim();
    if (dto.categoria !== undefined) tarea.categoria = dto.categoria;
    if (dto.tarifaUnitaria !== undefined) tarea.tarifaUnitaria = dto.tarifaUnitaria;
    if (dto.descripcion !== undefined) tarea.descripcion = dto.descripcion?.trim() || null;
    if (dto.activo !== undefined) tarea.activo = dto.activo;

    return this.tareasRepository.save(tarea);
  }

  async eliminar(id: number): Promise<{ mensaje: string }> {
    const tarea = await this.obtener(id);
    tarea.activo = false;
    await this.tareasRepository.save(tarea);
    return { mensaje: 'Tarea desactivada correctamente' };
  }
}
