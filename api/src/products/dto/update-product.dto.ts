import { CreateProductDto } from './create-product.dto';

/**
 * PUT recibe el producto completo: las reglas de negocio piden que
 * upcCode, categoryCode y subCategoryCode sean obligatorios también al editar.
 */
export class UpdateProductDto extends CreateProductDto {}
