import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value;
const trimUpper = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toUpperCase() : value;

/** Los decoradores se evalúan de abajo hacia arriba (ver CreateProductDto). */
export class CatalogNameDto {
  @Transform(trim)
  @MaxLength(80, { message: 'name admite máximo 80 caracteres' })
  @IsNotEmpty({ message: 'name es obligatorio' })
  @IsString({ message: 'name es obligatorio y debe ser texto' })
  name!: string;
}

export class CreateCategoryDto extends CatalogNameDto {
  @Transform(trimUpper)
  @Matches(/^[A-Z0-9]+$/, {
    message: 'code solo admite letras sin tildes y números, sin espacios',
  })
  @MaxLength(20, { message: 'code admite máximo 20 caracteres' })
  @IsNotEmpty({ message: 'code es obligatorio' })
  @IsString({ message: 'code es obligatorio y debe ser texto' })
  code!: string;
}

/**
 * El código de la SubCategoría es el de su Categoría más un sufijo
 * (LAC-LEC), igual que los del CSV y que exige la base de datos.
 */
export class CreateSubcategoryDto extends CatalogNameDto {
  @Transform(trimUpper)
  @Matches(/^[A-Z0-9]+-[A-Z0-9]+$/, {
    message: 'code debe tener la forma CATEGORIA-SUFIJO, por ejemplo LAC-LEC',
  })
  @MaxLength(30, { message: 'code admite máximo 30 caracteres' })
  @IsNotEmpty({ message: 'code es obligatorio' })
  @IsString({ message: 'code es obligatorio y debe ser texto' })
  code!: string;
}
