import type { DataSourceOptions } from 'typeorm';
import { Category } from '../catalog/entities/category.entity';
import { Subcategory } from '../catalog/entities/subcategory.entity';
import { Product } from '../products/entities/product.entity';
import { User } from '../users/entities/user.entity';
import { ImportRun } from '../import/entities/import-run.entity';
import { ImportRow } from '../import/entities/import-row.entity';
import { InitialSchema1764600000000 } from '../database/migrations/1764600000000-InitialSchema';
import { CatalogNames1764700000000 } from '../database/migrations/1764700000000-CatalogNames';
import { UserPasswordChangedAt1764800000000 } from '../database/migrations/1764800000000-UserPasswordChangedAt';

export const ENTITIES = [
  Category,
  Subcategory,
  Product,
  User,
  ImportRun,
  ImportRow,
];

export function buildDataSourceOptions(
  env: NodeJS.ProcessEnv = process.env,
): DataSourceOptions {
  return {
    type: 'postgres',
    url:
      env.DATABASE_URL ??
      'postgresql://prueba:prueba123@localhost:5432/productos_upc',
    entities: ENTITIES,
    migrations: [
      InitialSchema1764600000000,
      CatalogNames1764700000000,
      UserPasswordChangedAt1764800000000,
    ],
    // El esquema solo cambia con migraciones: nunca sincronizar automáticamente.
    synchronize: false,
    migrationsRun: false,
    logging: ['error'],
  };
}
