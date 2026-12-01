import { Controller, Get, Param } from '@nestjs/common';
import { CatalogService } from './catalog.service';

/** Consulta de solo lectura (admin y manager). El CRUD de catálogos está fuera del alcance. */
@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('categories')
  listCategories() {
    return this.catalog.listCategories();
  }

  @Get('categories/:categoryCode/subcategories')
  listSubcategories(@Param('categoryCode') categoryCode: string) {
    return this.catalog.listSubcategories(categoryCode);
  }

  @Get('subcategories/:subcategoryCode')
  getSubcategory(@Param('subcategoryCode') subcategoryCode: string) {
    return this.catalog.getSubcategory(subcategoryCode);
  }
}
