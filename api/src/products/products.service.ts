import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import type { AuthUser } from '../auth/auth.types';
import { CatalogService } from '../catalog/catalog.service';
import { toIsoUtc } from '../common/utils/date.util';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Product } from './entities/product.entity';

const PG_UNIQUE_VIOLATION = '23505';

export interface ProductResponse {
  id: number;
  upcCode: string;
  upcDescription: string | null;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: string;
  updatedDate: string;
  addedBy: string;
  modifiedBy: string;
  sourceId: number | null;
}

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product) private readonly products: Repository<Product>,
    private readonly catalog: CatalogService,
  ) {}

  async findAll(): Promise<ProductResponse[]> {
    const rows = await this.products.find({
      relations: { subcategory: true },
      order: { id: 'ASC' },
    });
    return rows.map(toResponse);
  }

  async findOne(id: number): Promise<ProductResponse> {
    return toResponse(await this.getOrFail(id));
  }

  async create(
    dto: CreateProductDto,
    user: AuthUser,
  ): Promise<ProductResponse> {
    await this.catalog.assertSubcategoryBelongs(
      dto.categoryCode,
      dto.subCategoryCode,
    );
    await this.assertUpcAvailable(dto.upcCode);
    const now = new Date();
    const product = this.products.create({
      upcCode: dto.upcCode,
      upcDescription: dto.upcDescription || null,
      subcategoryCode: dto.subCategoryCode,
      dateAdded: now,
      updatedDate: now,
      addedBy: user.username,
      modifiedBy: user.username,
      sourceId: null,
    });
    const saved = await this.saveHandlingConflicts(product);
    return this.findOne(saved.id);
  }

  async update(
    id: number,
    dto: UpdateProductDto,
    user: AuthUser,
  ): Promise<ProductResponse> {
    const product = await this.getOrFail(id);
    await this.catalog.assertSubcategoryBelongs(
      dto.categoryCode,
      dto.subCategoryCode,
    );
    if (dto.upcCode !== product.upcCode)
      await this.assertUpcAvailable(dto.upcCode);

    product.upcCode = dto.upcCode;
    product.upcDescription = dto.upcDescription || null;
    product.subcategoryCode = dto.subCategoryCode;
    product.updatedDate = new Date();
    product.modifiedBy = user.username;
    // Evita que TypeORM use la relación ya cargada en lugar del nuevo código.
    delete (product as Partial<Product>).subcategory;

    await this.saveHandlingConflicts(product);
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    const result = await this.products.delete({ id });
    if (!result.affected) throw notFound(id);
  }

  private async getOrFail(id: number): Promise<Product> {
    const product = await this.products.findOne({
      where: { id },
      relations: { subcategory: true },
    });
    if (!product) throw notFound(id);
    return product;
  }

  private async assertUpcAvailable(upcCode: string): Promise<void> {
    if (await this.products.exists({ where: { upcCode } }))
      throw upcConflict(upcCode);
  }

  /** Cubre la carrera entre la validación y el insert: la BD tiene la última palabra. */
  private async saveHandlingConflicts(product: Product): Promise<Product> {
    try {
      return await this.products.save(product);
    } catch (err) {
      if (
        err instanceof QueryFailedError &&
        (err.driverError as { code?: string })?.code === PG_UNIQUE_VIOLATION
      ) {
        throw upcConflict(product.upcCode);
      }
      throw err;
    }
  }
}

function notFound(id: number): NotFoundException {
  return new NotFoundException(`El producto con Id ${id} no existe`);
}

function upcConflict(upcCode: string): ConflictException {
  const message = `El UpcCode ${upcCode} ya existe en el catálogo`;
  return new ConflictException({
    error: 'Conflict',
    message,
    errors: [{ field: 'upcCode', messages: [message] }],
  });
}

function toResponse(p: Product): ProductResponse {
  return {
    id: p.id,
    upcCode: p.upcCode,
    upcDescription: p.upcDescription,
    categoryCode: p.subcategory.categoryCode,
    subCategoryCode: p.subcategoryCode,
    dateAdded: toIsoUtc(p.dateAdded),
    updatedDate: toIsoUtc(p.updatedDate),
    addedBy: p.addedBy,
    modifiedBy: p.modifiedBy,
    sourceId: p.sourceId,
  };
}
