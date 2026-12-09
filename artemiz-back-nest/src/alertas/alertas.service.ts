import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { AlertaStock } from '../entities/alerta-stock.entity';
import { TipoAlerta } from './enums/tipo-alerta.enum';

@Injectable()
export class AlertasService {
  constructor(
    @InjectRepository(AlertaStock)
    private readonly alertasRepository: Repository<AlertaStock>,
  ) {}

  private repositorio(manager?: EntityManager): Repository<AlertaStock> {
    return manager ? manager.getRepository(AlertaStock) : this.alertasRepository;
  }

  async crear(
    tipo: TipoAlerta,
    referenciaId: number,
    mensaje: string,
    manager?: EntityManager,
  ): Promise<AlertaStock> {
    const repo = this.repositorio(manager);
    const alerta = repo.create({ tipo, referenciaId, mensaje });
    return repo.save(alerta);
  }

  async crearAlertaStockMinimo(
    productoId: number,
    nombreProducto: string,
    cantidadBase: number,
    stockMinimo: number,
    manager?: EntityManager,
  ): Promise<AlertaStock | null> {
    const repo = this.repositorio(manager);
    const existente = await repo.findOne({
      where: {
        tipo: TipoAlerta.PRODUCTO,
        referenciaId: productoId,
        atendida: false,
      },
      order: { creadoEn: 'DESC' },
    });

    const mensaje = `El producto "${nombreProducto}" tiene ${cantidadBase} en stock base y su minimo es ${stockMinimo}.`;

    if (existente) {
      if (existente.mensaje !== mensaje) {
        existente.mensaje = mensaje;
        existente.leida = false;
        return repo.save(existente);
      }
      return existente;
    }

    return this.crear(TipoAlerta.PRODUCTO, productoId, mensaje, manager);
  }

  async listar(soloNoLeidas = false): Promise<AlertaStock[]> {
    return this.alertasRepository.find({
      where: soloNoLeidas ? { leida: false } : {},
      order: { creadoEn: 'DESC' },
      take: 100,
    });
  }

  async marcarLeida(id: number): Promise<AlertaStock> {
    const alerta = await this.alertasRepository.findOne({ where: { id } });
    if (!alerta) throw new NotFoundException('Alerta no encontrada');
    alerta.leida = true;
    return this.alertasRepository.save(alerta);
  }

  async marcarAtendida(id: number): Promise<AlertaStock> {
    const alerta = await this.alertasRepository.findOne({ where: { id } });
    if (!alerta) throw new NotFoundException('Alerta no encontrada');
    alerta.leida = true;
    alerta.atendida = true;
    return this.alertasRepository.save(alerta);
  }

  async contarNoLeidas(): Promise<{ total: number }> {
    const total = await this.alertasRepository.count({ where: { leida: false } });
    return { total };
  }
}
