import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from './entities/category.entity';
import { Subcategory } from './entities/subcategory.entity';

@Injectable()
export class CatalogService {
  constructor(
    @InjectRepository(Category)
    private readonly categories: Repository<Category>,
    @InjectRepository(Subcategory)
    private readonly subcategories: Repository<Subcategory>,
  ) {}

  async listCategories() {
    const rows = await this.categories.find({
      relations: { subcategories: true },
      order: { code: 'ASC', subcategories: { code: 'ASC' } },
    });
    return rows.map((c) => ({
      code: c.code,
      subcategories: c.subcategories.map((s) => s.code),
    }));
  }

  async listSubcategories(categoryCode: string) {
    const code = categoryCode.toUpperCase();
    const exists = await this.categories.exists({ where: { code } });
    if (!exists) throw new NotFoundException(`La Categoría ${code} no existe`);
    const rows = await this.subcategories.find({
      where: { categoryCode: code },
      order: { code: 'ASC' },
    });
    return rows.map((s) => ({ code: s.code, categoryCode: s.categoryCode }));
  }

  /** Desde una SubCategoría: su Categoría y todos sus productos (HU-01, criterio 1). */
  async getSubcategory(subcategoryCode: string) {
    const code = subcategoryCode.toUpperCase();
    const sub = await this.subcategories.findOne({
      where: { code },
      relations: { products: true },
      order: { products: { id: 'ASC' } },
    });
    if (!sub) throw new NotFoundException(`La SubCategoría ${code} no existe`);
    return {
      code: sub.code,
      categoryCode: sub.categoryCode,
      products: sub.products.map((p) => ({
        id: p.id,
        upcCode: p.upcCode,
        upcDescription: p.upcDescription,
      })),
    };
  }

  /** Valida que la SubCategoría exista y pertenezca a la Categoría indicada (400 si no). */
  async assertSubcategoryBelongs(
    categoryCode: string,
    subcategoryCode: string,
  ): Promise<void> {
    const sub = await this.subcategories.findOne({
      where: { code: subcategoryCode },
    });
    let message: string | null = null;
    if (!sub) message = `La SubCategoría ${subcategoryCode} no existe`;
    else if (sub.categoryCode !== categoryCode)
      message = `La SubCategoría ${subcategoryCode} no pertenece a la Categoría ${categoryCode}`;
    if (message) {
      throw new BadRequestException({
        error: 'Bad Request',
        message,
        errors: [{ field: 'subCategoryCode', messages: [message] }],
      });
    }
  }
}
