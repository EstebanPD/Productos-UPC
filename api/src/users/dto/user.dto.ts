import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  IsByteLength,
  MaxLength,
  MinLength,
} from 'class-validator';

const trimLower = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

/**
 * Política de contraseña (OWASP ASVS 2.1): mínimo 10 caracteres y máximo 72
 * bytes, que es lo que bcrypt alcanza a usar. Sin reglas de composición forzadas.
 * Los decoradores se evalúan de abajo hacia arriba (ver CreateProductDto).
 */
export class PasswordDto {
  @IsByteLength(0, 72, {
    message: 'password admite máximo 72 bytes (las tildes y la ñ ocupan 2)',
  })
  @MinLength(10, { message: 'password debe tener al menos 10 caracteres' })
  @IsNotEmpty({ message: 'password es obligatorio' })
  @IsString({ message: 'password es obligatorio y debe ser texto' })
  password!: string;
}

export class UsernameDto {
  @Transform(trimLower)
  @IsEmail({}, { message: 'username debe ser un correo válido' })
  @MaxLength(150, { message: 'username admite máximo 150 caracteres' })
  @IsNotEmpty({ message: 'username es obligatorio' })
  @IsString({ message: 'username es obligatorio y debe ser texto' })
  username!: string;
}

/** El rol no se recibe: este módulo solo crea managers. */
export class CreateUserDto extends UsernameDto {
  @IsByteLength(0, 72, {
    message: 'password admite máximo 72 bytes (las tildes y la ñ ocupan 2)',
  })
  @MinLength(10, { message: 'password debe tener al menos 10 caracteres' })
  @IsNotEmpty({ message: 'password es obligatorio' })
  @IsString({ message: 'password es obligatorio y debe ser texto' })
  password!: string;
}
