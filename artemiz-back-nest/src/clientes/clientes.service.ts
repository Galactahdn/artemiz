import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Pool } from 'pg';
import { CrearClienteDto } from './dto/crear-cliente.dto';
import { ActualizarClienteDto } from './dto/actualizar-cliente.dto';

@Injectable()
export class ClientesService {
  constructor(@Inject('PG_POOL') private readonly pool: Pool) {}

  async listar() {
    const result = await this.pool.query(
      `SELECT id, nombre, telefono, email, direccion, activo, creado_en 
       FROM clientes 
       WHERE activo = true 
       ORDER BY nombre ASC`
    );
    return result.rows;
  }

  async obtener(id: number) {
    const result = await this.pool.query(
      'SELECT id, nombre, telefono, email, direccion, activo, creado_en FROM clientes WHERE id = $1 AND activo = true',
      [id],
    );
    if (result.rows.length === 0) throw new NotFoundException('Cliente no encontrado');
    return result.rows[0];
  }

  async crear(dto: CrearClienteDto) {
    const result = await this.pool.query(
      `INSERT INTO clientes (nombre, telefono, email, direccion) VALUES ($1, $2, $3, $4) RETURNING *`,
      [
        dto.nombre.trim(),
        dto.telefono?.trim() || null,
        dto.email?.trim() || null,
        dto.direccion?.trim() || null,
      ],
    );
    return result.rows[0];
  }

  async actualizar(id: number, dto: ActualizarClienteDto) {
    await this.obtener(id);
    const campos: string[] = [];
    const valores: any[] = [];
    let index = 1;

    if (dto.nombre !== undefined) { campos.push(`nombre = $${index++}`); valores.push(dto.nombre.trim()); }
    if (dto.telefono !== undefined) { campos.push(`telefono = $${index++}`); valores.push(dto.telefono?.trim() || null); }
    if (dto.email !== undefined) { campos.push(`email = $${index++}`); valores.push(dto.email?.trim() || null); }
    if (dto.direccion !== undefined) { campos.push(`direccion = $${index++}`); valores.push(dto.direccion?.trim() || null); }

    if (campos.length === 0) throw new BadRequestException('No hay campos para actualizar');
    
    valores.push(id);
    const result = await this.pool.query(
      `UPDATE clientes SET ${campos.join(', ')} WHERE id = $${index} RETURNING *`,
      valores,
    );
    return result.rows[0];
  }

  async eliminar(id: number) {
    await this.obtener(id);
    await this.pool.query('UPDATE clientes SET activo = false WHERE id = $1', [id]);
    return { mensaje: 'Cliente desactivado correctamente' };
  }
}