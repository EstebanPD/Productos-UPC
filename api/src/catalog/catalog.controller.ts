import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../users/entities/user.entity';
import { CatalogService } from './catalog.service';
import {
  CatalogNameDto,
  CreateCategoryDto,
  CreateSubcategoryDto,
} from './dto/catalog.dto';

/**
 * Consulta: admin y manager. Administración (crear, renombrar, eliminar): solo admin.
 * Los códigos no se editan: son la llave que usan los productos y la carga del CSV;
 * lo que se puede cambiar es el nombre.
 */
@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('categories')
  listCategories() {
    return this.catalog.listCategories();
  }

  /** Árbol con nombres y número de productos, para la pantalla de administración. */
  @Get('categories/tree')
  @Roles(Role.Admin)
  getTree() {
    return this.catalog.getTree();
  }

  @Post('categories')
  @Roles(Role.Admin)
  createCategory(@Body() dto: CreateCategoryDto) {
    return this.catalog.createCategory(dto);
  }

  @Put('categories/:categoryCode')
  @Roles(Role.Admin)
  renameCategory(
    @Param('categoryCode') categoryCode: string,
    @Body() dto: CatalogNameDto,
  ) {
    return this.catalog.renameCategory(categoryCode, dto);
  }

  @Delete('categories/:categoryCode')
  @Roles(Role.Admin)
  @HttpCode(204)
  removeCategory(@Param('categoryCode') categoryCode: string) {
    return this.catalog.removeCategory(categoryCode);
  }

  @Get('categories/:categoryCode/subcategories')
  listSubcategories(@Param('categoryCode') categoryCode: string) {
    return this.catalog.listSubcategories(categoryCode);
  }

  @Post('categories/:categoryCode/subcategories')
  @Roles(Role.Admin)
  createSubcategory(
    @Param('categoryCode') categoryCode: string,
    @Body() dto: CreateSubcategoryDto,
  ) {
    return this.catalog.createSubcategory(categoryCode, dto);
  }

  @Get('subcategories/:subcategoryCode')
  getSubcategory(@Param('subcategoryCode') subcategoryCode: string) {
    return this.catalog.getSubcategory(subcategoryCode);
  }

  @Put('subcategories/:subcategoryCode')
  @Roles(Role.Admin)
  renameSubcategory(
    @Param('subcategoryCode') subcategoryCode: string,
    @Body() dto: CatalogNameDto,
  ) {
    return this.catalog.renameSubcategory(subcategoryCode, dto);
  }

  @Delete('subcategories/:subcategoryCode')
  @Roles(Role.Admin)
  @HttpCode(204)
  removeSubcategory(@Param('subcategoryCode') subcategoryCode: string) {
    return this.catalog.removeSubcategory(subcategoryCode);
  }
}
