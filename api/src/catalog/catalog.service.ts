import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import type {
  CatalogNameDto,
  CreateCategoryDto,
  CreateSubcategoryDto,
} from './dto/catalog.dto';
import { Product } from '../products/entities/product.entity';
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
      name: c.name,
      subcategories: c.subcategories.map((s) => s.code),
    }));
  }

  /**
   * Árbol para el módulo de administración: Categorías con sus SubCategorías,
   * nombres y cuántos productos cuelgan de cada una (para saber qué se puede borrar).
   */
  async getTree(): Promise<CategoryNode[]> {
    const rows = await this.categories.query<
      {
        category_code: string;
        category_name: string | null;
        code: string | null;
        name: string | null;
        products: number;
      }[]
    >(`
      SELECT c.code AS category_code, c.name AS category_name,
             s.code, s.name, count(p.id)::int AS products
        FROM categories c
        LEFT JOIN subcategories s ON s.category_code = c.code
        LEFT JOIN products p ON p.subcategory_code = s.code
       GROUP BY c.code, c.name, s.code, s.name
       ORDER BY c.code, s.code`);
    const tree = new Map<string, CategoryNode>();
    for (const r of rows) {
      let node = tree.get(r.category_code);
      if (!node) {
        node = {
          code: r.category_code,
          name: r.category_name,
          productCount: 0,
          subcategories: [],
        };
        tree.set(r.category_code, node);
      }
      if (r.code) {
        node.subcategories.push({
          code: r.code,
          name: r.name,
          productCount: r.products,
        });
        node.productCount += r.products;
      }
    }
    return [...tree.values()];
  }

  async createCategory(dto: CreateCategoryDto) {
    if (await this.categories.exists({ where: { code: dto.code } }))
      throw codeConflict('La Categoría', dto.code);
    await this.insertOrConflict(
      () => this.categories.insert({ code: dto.code, name: dto.name }),
      'La Categoría',
      dto.code,
    );
    return { code: dto.code, name: dto.name, subcategories: [] };
  }

  async renameCategory(code: string, dto: CatalogNameDto) {
    const category = await this.categoryOrFail(code);
    category.name = dto.name;
    await this.categories.save(category);
    return { code: category.code, name: category.name };
  }

  /** Solo se borra vacía: la BD también lo impide (ON DELETE RESTRICT). */
  async removeCategory(code: string): Promise<void> {
    const category = await this.categoryOrFail(code);
    const count = await this.subcategories.count({
      where: { categoryCode: category.code },
    });
    if (count > 0) {
      throw new ConflictException(
        `La Categoría ${category.code} tiene ${count} SubCategoría(s). Elimínalas antes de borrarla.`,
      );
    }
    await this.categories.delete({ code: category.code });
  }

  async createSubcategory(categoryCode: string, dto: CreateSubcategoryDto) {
    const category = await this.categoryOrFail(categoryCode);
    if (!dto.code.startsWith(`${category.code}-`)) {
      const message = `El código debe empezar por ${category.code}- (la Categoría a la que pertenece)`;
      throw new BadRequestException({
        error: 'Bad Request',
        message,
        errors: [{ field: 'code', messages: [message] }],
      });
    }
    if (await this.subcategories.exists({ where: { code: dto.code } }))
      throw codeConflict('La SubCategoría', dto.code);
    await this.insertOrConflict(
      () =>
        this.subcategories.insert({
          code: dto.code,
          name: dto.name,
          categoryCode: category.code,
        }),
      'La SubCategoría',
      dto.code,
    );
    return { code: dto.code, name: dto.name, categoryCode: category.code };
  }

  async renameSubcategory(code: string, dto: CatalogNameDto) {
    const sub = await this.subcategoryOrFail(code);
    sub.name = dto.name;
    await this.subcategories.save(sub);
    return { code: sub.code, name: sub.name, categoryCode: sub.categoryCode };
  }

  async removeSubcategory(code: string): Promise<void> {
    const sub = await this.subcategoryOrFail(code);
    const count = await this.categories.manager.count(Product, {
      where: { subcategoryCode: sub.code },
    });
    if (count > 0) {
      throw new ConflictException(
        `La SubCategoría ${sub.code} tiene ${count} producto(s). Reasígnalos o elimínalos antes de borrarla.`,
      );
    }
    await this.subcategories.delete({ code: sub.code });
  }

  private async categoryOrFail(code: string): Promise<Category> {
    const upper = code.toUpperCase();
    const category = await this.categories.findOne({ where: { code: upper } });
    if (!category)
      throw new NotFoundException(`La Categoría ${upper} no existe`);
    return category;
  }

  private async subcategoryOrFail(code: string): Promise<Subcategory> {
    const upper = code.toUpperCase();
    const sub = await this.subcategories.findOne({ where: { code: upper } });
    if (!sub) throw new NotFoundException(`La SubCategoría ${upper} no existe`);
    return sub;
  }

  /** Cubre la carrera entre la validación y el insert: la BD tiene la última palabra. */
  private async insertOrConflict(
    insert: () => Promise<unknown>,
    what: string,
    code: string,
  ): Promise<void> {
    try {
      await insert();
    } catch (err) {
      if (
        err instanceof QueryFailedError &&
        (err.driverError as { code?: string })?.code === '23505'
      ) {
        throw codeConflict(what, code);
      }
      throw err;
    }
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

export interface SubcategoryNode {
  code: string;
  name: string | null;
  productCount: number;
}

export interface CategoryNode extends SubcategoryNode {
  subcategories: SubcategoryNode[];
}

function codeConflict(what: string, code: string): ConflictException {
  const message = `${what} ${code} ya existe`;
  return new ConflictException({
    error: 'Conflict',
    message,
    errors: [{ field: 'code', messages: [message] }],
  });
}
