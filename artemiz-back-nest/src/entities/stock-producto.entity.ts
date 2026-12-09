import { Column, Entity, JoinColumn, OneToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Producto } from './producto.entity';

@Entity('stock_producto')
export class StockProducto {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'producto_id' })
  productoId!: number;

  @Column({ name: 'cantidad_base', type: 'numeric', precision: 10, scale: 2, default: 0 })
  cantidadBase!: number;

  @Column({ name: 'cantidad_lista', type: 'numeric', precision: 10, scale: 2, default: 0 })
  cantidadLista!: number;
    
  @UpdateDateColumn({ name: 'actualizado_en' })
  actualizadoEn!: Date;

  @OneToOne(() => Producto, (producto) => producto.stock)
  @JoinColumn({ name: 'producto_id' })
  producto!: Producto;
}