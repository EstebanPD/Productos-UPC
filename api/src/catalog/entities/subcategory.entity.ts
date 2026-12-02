import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
} from 'typeorm';
import { Category } from './category.entity';
import { Product } from '../../products/entities/product.entity';

@Entity({ name: 'subcategories' })
export class Subcategory {
  @PrimaryColumn({ type: 'varchar', length: 30 })
  code!: string;

  @Column({ name: 'category_code', type: 'varchar', length: 20 })
  categoryCode!: string;

  @ManyToOne(() => Category, (c) => c.subcategories, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'category_code' })
  category!: Category;

  @OneToMany(() => Product, (p) => p.subcategory)
  products!: Product[];

  @Column({ type: 'varchar', length: 80, nullable: true })
  name!: string | null;

  @Column({ name: 'created_at', type: 'timestamptz', default: () => 'now()' })
  createdAt!: Date;
}
