import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Momento del último cambio de contraseña. Los tokens emitidos antes de esa
 * fecha dejan de valer, así que cambiar la clave de un manager cierra sus
 * sesiones abiertas (OWASP A07).
 */
export class UserPasswordChangedAt1764800000000 implements MigrationInterface {
  name = 'UserPasswordChangedAt1764800000000';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(
      `ALTER TABLE users ADD COLUMN password_changed_at timestamptz NULL`,
    );
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE users DROP COLUMN password_changed_at`);
  }
}
