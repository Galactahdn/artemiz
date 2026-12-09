import { Column, CreateDateColumn, Entity, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { StockProducto } from './stock-producto.entity';

@Entity('productos')
export class Producto {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ length: 100 })
  nombre!: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  tipo!: string | null;

  @Column({ type: 'text', nullable: true })
  descripcion!: string | null;

  @Column({ name: 'precio_venta', type: 'numeric', precision: 10, scale: 2, default: 0 })
  precioVenta!: number;

  @Column({ name: 'precio_docena', type: 'numeric', precision: 10, scale: 2, default: 0 })
  precioDocena!: number;

  @Column({ name: 'imagen_url', type: 'text', nullable: true })
  imagenUrl!    : string | null;

  @Column({ name: 'stock_minimo', type: 'numeric', precision: 10, scale: 2, default: 0 })
  stockMinimo!: number;

  @Column({ default: true })
  activo!: boolean;

  @CreateDateColumn({ name: 'creado_en' })
  creadoEn!: Date;

  @OneToOne(() => StockProducto, (stock) => stock.producto, { cascade: true })
  stock!: StockProducto;
}