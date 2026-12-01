import { Column, Entity, OneToMany, PrimaryColumn } from 'typeorm';
import { Subcategory } from './subcategory.entity';

@Entity({ name: 'categories' })
export class Category {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  code!: string;

  @Column({ name: 'created_at', type: 'timestamptz', default: () => 'now()' })
  createdAt!: Date;

  @OneToMany(() => Subcategory, (s) => s.category)
  subcategories!: Subcategory[];
}
