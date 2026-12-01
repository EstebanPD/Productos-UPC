import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Put,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../users/entities/user.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductsService } from './products.service';

const idPipe = new ParseIntPipe({
  exceptionFactory: () =>
    new BadRequestException('El Id debe ser un número entero'),
});

@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  findAll() {
    return this.products.findAll();
  }

  @Get(':id')
  findOne(@Param('id', idPipe) id: number) {
    return this.products.findOne(id);
  }

  @Post()
  @Roles(Role.Admin)
  create(@Body() dto: CreateProductDto, @CurrentUser() user: AuthUser) {
    return this.products.create(dto, user);
  }

  /**
   * Solo PUT: la regla de negocio exige upcCode, categoryCode y subCategoryCode
   * también al editar, así que la actualización siempre envía el producto
   * completo (reemplazo), que es la semántica de PUT y no la de PATCH.
   */
  @Put(':id')
  @Roles(Role.Admin)
  update(
    @Param('id', idPipe) id: number,
    @Body() dto: UpdateProductDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.products.update(id, dto, user);
  }

  /** DELETE y no GET: un GET no debe cambiar estado (prefetch, crawlers, CSRF). */
  @Delete(':id')
  @Roles(Role.Admin)
  @HttpCode(204)
  remove(@Param('id', idPipe) id: number) {
    return this.products.remove(id);
  }
}
