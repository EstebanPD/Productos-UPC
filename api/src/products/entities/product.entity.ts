import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Subcategory } from '../../catalog/entities/subcategory.entity';

@Entity({ name: 'products' })
export class Product {
  @PrimaryGeneratedColumn()
  id!: number;

  /** Id de la fila en el CSV de origen (null para productos creados desde la app). */
  @Column({ name: 'source_id', type: 'int', nullable: true })
  sourceId!: number | null;

  /**
   * Se guarda como char(12) con CHECK de 12 dígitos y no como numérico:
   * un tipo numérico pierde los ceros a la izquierda (ver ia/decisiones.md).
   */
  @Column({ name: 'upc_code', type: 'char', length: 12, unique: true })
  upcCode!: string;

  @Column({
    name: 'upc_description',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  upcDescription!: string | null;

  @Column({ name: 'subcategory_code', type: 'varchar', length: 30 })
  subcategoryCode!: string;

  @ManyToOne(() => Subcategory, (s) => s.products, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'subcategory_code' })
  subcategory!: Subcategory;

  @Column({ name: 'date_added', type: 'timestamptz' })
  dateAdded!: Date;

  @Column({ name: 'updated_date', type: 'timestamptz' })
  updatedDate!: Date;

  @Column({ name: 'added_by', type: 'varchar', length: 100 })
  addedBy!: string;

  @Column({ name: 'modified_by', type: 'varchar', length: 100 })
  modifiedBy!: string;
}
