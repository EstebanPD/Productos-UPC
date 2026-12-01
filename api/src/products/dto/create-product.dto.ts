import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
const trimUpper = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toUpperCase() : value;

/**
 * Las fechas y usuarios de auditoría (dateAdded, addedBy, updatedDate, modifiedBy)
 * NO se aceptan del cliente: los fija el servidor con la hora UTC y el usuario
 * del token, para que no se puedan falsificar (ver ia/decisiones.md).
 *
 * Nota: class-validator evalúa los decoradores de abajo hacia arriba y, con
 * stopAtFirstError, se queda con el primer error; por eso IsString va al final.
 */
export class CreateProductDto {
  @Transform(trim)
  @Matches(/^\d{12}$/, { message: 'upcCode debe tener exactamente 12 dígitos' })
  @IsNotEmpty({ message: 'upcCode es obligatorio' })
  @IsString({ message: 'upcCode es obligatorio y debe ser texto' })
  upcCode!: string;

  @IsOptional()
  @Transform(trim)
  @MaxLength(200, { message: 'upcDescription admite máximo 200 caracteres' })
  @IsString({ message: 'upcDescription debe ser texto' })
  upcDescription?: string;

  @Transform(trimUpper)
  @MaxLength(20, { message: 'categoryCode admite máximo 20 caracteres' })
  @IsNotEmpty({ message: 'categoryCode es obligatorio' })
  @IsString({ message: 'categoryCode es obligatorio y debe ser texto' })
  categoryCode!: string;

  @Transform(trimUpper)
  @MaxLength(30, { message: 'subCategoryCode admite máximo 30 caracteres' })
  @IsNotEmpty({ message: 'subCategoryCode es obligatorio' })
  @IsString({ message: 'subCategoryCode es obligatorio y debe ser texto' })
  subCategoryCode!: string;
}
