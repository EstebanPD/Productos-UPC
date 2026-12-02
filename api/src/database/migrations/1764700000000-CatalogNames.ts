import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Nombre legible para Categorías y SubCategorías, para el módulo de
 * administración de catálogos. Es opcional porque las que vienen del CSV
 * solo traen el código; el administrador puede completarlo después.
 */
export class CatalogNames1764700000000 implements MigrationInterface {
  name = 'CatalogNames1764700000000';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE categories ADD COLUMN name varchar(80) NULL`);
    await q.query(`ALTER TABLE subcategories ADD COLUMN name varchar(80) NULL`);
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE subcategories DROP COLUMN name`);
    await q.query(`ALTER TABLE categories DROP COLUMN name`);
  }
}
