import type { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1764600000000 implements MigrationInterface {
  name = 'InitialSchema1764600000000';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(`
      CREATE TABLE categories (
        code        varchar(20) PRIMARY KEY CHECK (code ~ '^[A-Z0-9]+$'),
        created_at  timestamptz NOT NULL DEFAULT now()
      )`);

    await q.query(`
      CREATE TABLE subcategories (
        code           varchar(30) PRIMARY KEY CHECK (code ~ '^[A-Z0-9]+-[A-Z0-9]+$'),
        category_code  varchar(20) NOT NULL REFERENCES categories(code) ON DELETE RESTRICT,
        created_at     timestamptz NOT NULL DEFAULT now(),
        -- La subcategoría debe pertenecer a su categoría (prefijo del código).
        CONSTRAINT ck_subcategory_prefix CHECK (code LIKE category_code || '-%')
      )`);
    await q.query(
      `CREATE INDEX ix_subcategories_category ON subcategories(category_code)`,
    );

    await q.query(`
      CREATE TABLE products (
        id                serial PRIMARY KEY,
        source_id         int NULL,
        upc_code          char(12) NOT NULL CHECK (upc_code ~ '^[0-9]{12}$'),
        upc_description   varchar(200) NULL,
        subcategory_code  varchar(30) NOT NULL REFERENCES subcategories(code) ON DELETE RESTRICT,
        date_added        timestamptz NOT NULL,
        updated_date      timestamptz NOT NULL,
        added_by          varchar(100) NOT NULL,
        modified_by       varchar(100) NOT NULL,
        CONSTRAINT uq_products_upc_code UNIQUE (upc_code)
      )`);
    await q.query(
      `CREATE INDEX ix_products_subcategory ON products(subcategory_code)`,
    );

    await q.query(`CREATE TYPE user_role AS ENUM ('admin', 'manager')`);
    await q.query(`
      CREATE TABLE users (
        id             serial PRIMARY KEY,
        username       varchar(150) NOT NULL UNIQUE,
        password_hash  varchar(100) NOT NULL,
        role           user_role NOT NULL,
        created_at     timestamptz NOT NULL DEFAULT now()
      )`);

    await q.query(`
      CREATE TABLE import_runs (
        id           serial PRIMARY KEY,
        file_name    varchar(255) NOT NULL,
        file_sha256  char(64) NOT NULL,
        started_at   timestamptz NOT NULL DEFAULT now(),
        finished_at  timestamptz NULL,
        summary      jsonb NULL
      )`);

    await q.query(`
      CREATE TABLE import_rows (
        id           serial PRIMARY KEY,
        file_sha256  char(64) NOT NULL,
        line_number  int NOT NULL,
        raw_line     text NOT NULL,
        raw_fields   jsonb NOT NULL,
        status       varchar(20) NOT NULL,
        errors       jsonb NOT NULL DEFAULT '[]'::jsonb,
        warnings     jsonb NOT NULL DEFAULT '[]'::jsonb,
        last_run_id  int NOT NULL REFERENCES import_runs(id),
        CONSTRAINT uq_import_rows_file_line UNIQUE (file_sha256, line_number)
      )`);
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE import_rows`);
    await q.query(`DROP TABLE import_runs`);
    await q.query(`DROP TABLE users`);
    await q.query(`DROP TYPE user_role`);
    await q.query(`DROP TABLE products`);
    await q.query(`DROP TABLE subcategories`);
    await q.query(`DROP TABLE categories`);
  }
}
