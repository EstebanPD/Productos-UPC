import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource } from '@nestjs/typeorm';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { parse } from 'csv-parse/sync';
import * as bcrypt from 'bcryptjs';
import { DataSource, EntityManager } from 'typeorm';
import { Role } from '../users/entities/user.entity';
import {
  CSV_HEADER,
  NormalizedProductRow,
  sameProductData,
  validateCsvRow,
} from './csv-row.validator';
import type { ImportRowStatus } from './entities/import-row.entity';

interface ParsedRecord {
  record: string[];
  raw: string;
  info: { lines: number };
}

export interface ImportSummary {
  runId: number;
  file: string;
  fileSha256: string;
  rowsRead: number;
  imported: number;
  alreadyLoaded: number;
  duplicates: number;
  rejected: number;
  rowsWithWarnings: number;
  totals: {
    categories: number;
    subcategories: number;
    products: number;
    users: number;
  };
  rejectedRows: { line: number; sourceId: string; errors: string[] }[];
  warningRows: { line: number; sourceId: string; warnings: string[] }[];
}

const BCRYPT_ROUNDS = 12;

@Injectable()
export class ImportService {
  private readonly logger = new Logger(ImportService.name);

  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly config: ConfigService,
  ) {}

  async run(csvPath: string): Promise<ImportSummary> {
    const buffer = await readFile(csvPath);
    const fileSha256 = createHash('sha256').update(buffer).digest('hex');
    const records = this.parse(buffer);

    return this.dataSource.transaction(async (em) => {
      // Evita dos cargas simultáneas (p. ej. dos workers) sobre la misma base.
      await em.query('SELECT pg_advisory_xact_lock(hashtext($1))', [
        'csv-import',
      ]);

      const [{ id: runId }] = await em.query<{ id: number }[]>(
        'INSERT INTO import_runs (file_name, file_sha256) VALUES ($1, $2) RETURNING id',
        [basename(csvPath), fileSha256],
      );

      const summary: ImportSummary = {
        runId,
        file: basename(csvPath),
        fileSha256,
        rowsRead: records.length,
        imported: 0,
        alreadyLoaded: 0,
        duplicates: 0,
        rejected: 0,
        rowsWithWarnings: 0,
        totals: { categories: 0, subcategories: 0, products: 0, users: 0 },
        rejectedRows: [],
        warningRows: [],
      };

      // Filas que ya entraron al catálogo en cargas anteriores. No se reinsertan:
      // si un producto se eliminó o cambió de UPC desde la app, eso se respeta.
      const previousRows = await em.query<{ raw_line: string }[]>(
        `SELECT DISTINCT raw_line FROM import_rows WHERE status IN ('imported', 'already_loaded')`,
      );
      const alreadyImported = new Set(previousRows.map((r) => r.raw_line));

      const seenUpc = new Map<
        string,
        { line: number; data: NormalizedProductRow }
      >();

      for (const { record, raw, info } of records) {
        const line = info.lines;
        const sourceId = record[0] ?? '';
        const rawLine = raw.replace(/\r?\n$/, '');
        const result = validateCsvRow(record);
        const errors = [...result.errors];
        let status: ImportRowStatus;

        if (!result.data) {
          status = 'rejected';
        } else {
          const previous = seenUpc.get(result.data.upcCode);
          if (previous && sameProductData(previous.data, result.data)) {
            status = 'duplicate';
            result.warnings.push(
              `Duplicado exacto de la línea ${previous.line}; no se vuelve a cargar`,
            );
          } else if (previous) {
            status = 'rejected';
            errors.push(
              `UpcCode ${result.data.upcCode} ya aparece en la línea ${previous.line} con datos distintos; se conserva el primero`,
            );
          } else {
            seenUpc.set(result.data.upcCode, { line, data: result.data });
            const inserted =
              !alreadyImported.has(rawLine) &&
              (await this.upsertProduct(em, result.data));
            status = inserted ? 'imported' : 'already_loaded';
          }
        }

        if (status === 'imported') summary.imported++;
        if (status === 'already_loaded') summary.alreadyLoaded++;
        if (status === 'duplicate') summary.duplicates++;
        if (status === 'rejected') {
          summary.rejected++;
          summary.rejectedRows.push({ line, sourceId, errors });
        }
        if (result.warnings.length > 0) {
          summary.rowsWithWarnings++;
          summary.warningRows.push({
            line,
            sourceId,
            warnings: result.warnings,
          });
        }

        await em.query(
          `INSERT INTO import_rows (file_sha256, line_number, raw_line, raw_fields, status, errors, warnings, last_run_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (file_sha256, line_number) DO UPDATE
             SET status = EXCLUDED.status, errors = EXCLUDED.errors,
                 warnings = EXCLUDED.warnings, last_run_id = EXCLUDED.last_run_id`,
          [
            fileSha256,
            line,
            rawLine,
            JSON.stringify(record),
            status,
            JSON.stringify(errors),
            JSON.stringify(result.warnings),
            runId,
          ],
        );
      }

      await this.seedUsers(em);
      summary.totals = await this.totals(em);

      await em.query(
        'UPDATE import_runs SET finished_at = now(), summary = $2 WHERE id = $1',
        [runId, JSON.stringify(summary)],
      );
      this.logger.log(
        `Carga ${runId}: ${summary.rowsRead} filas leídas, ${summary.imported} nuevas, ${summary.alreadyLoaded} ya cargadas, ` +
          `${summary.duplicates} duplicadas, ${summary.rejected} rechazadas`,
      );
      return summary;
    });
  }

  private parse(buffer: Buffer): ParsedRecord[] {
    const rows = parse(buffer, {
      bom: true,
      raw: true,
      info: true,
      relax_column_count: true,
      skip_empty_lines: true,
    }) as unknown as ParsedRecord[];
    const [header, ...data] = rows;
    const expected = CSV_HEADER.join(',');
    if (!header || header.record.map((h) => h.trim()).join(',') !== expected) {
      throw new Error(
        `Encabezado del CSV inesperado. Se esperaba: ${expected}`,
      );
    }
    return data;
  }

  /** Devuelve true si el producto se insertó; false si ya existía (carga idempotente). */
  private async upsertProduct(
    em: EntityManager,
    p: NormalizedProductRow,
  ): Promise<boolean> {
    await em.query(
      'INSERT INTO categories (code) VALUES ($1) ON CONFLICT DO NOTHING',
      [p.categoryCode],
    );
    await em.query(
      'INSERT INTO subcategories (code, category_code) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [p.subcategoryCode, p.categoryCode],
    );
    const inserted = await em.query<{ id: number }[]>(
      `INSERT INTO products (source_id, upc_code, upc_description, subcategory_code,
                             date_added, updated_date, added_by, modified_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (upc_code) DO NOTHING
       RETURNING id`,
      [
        p.sourceId,
        p.upcCode,
        p.upcDescription,
        p.subcategoryCode,
        p.dateAdded,
        p.updatedDate,
        p.addedBy,
        p.modifiedBy,
      ],
    );
    return inserted.length > 0;
  }

  /**
   * Crea los usuarios iniciales si no existen. Las contraseñas se guardan con
   * bcrypt; si ya existen no se sobrescriben (no se revierte un cambio de clave).
   */
  private async seedUsers(em: EntityManager): Promise<void> {
    const users = [
      {
        username: this.config.get<string>(
          'SEED_ADMIN_USERNAME',
          'admin@demo.local',
        ),
        password: this.config.get<string>('SEED_ADMIN_PASSWORD', 'Admin123!'),
        role: Role.Admin,
      },
      {
        username: this.config.get<string>(
          'SEED_MANAGER_USERNAME',
          'manager@demo.local',
        ),
        password: this.config.get<string>(
          'SEED_MANAGER_PASSWORD',
          'Manager123!',
        ),
        role: Role.Manager,
      },
    ];
    for (const u of users) {
      const hash = await bcrypt.hash(u.password, BCRYPT_ROUNDS);
      await em.query(
        `INSERT INTO users (username, password_hash, role) VALUES ($1, $2, $3)
         ON CONFLICT (username) DO NOTHING`,
        [u.username.toLowerCase(), hash, u.role],
      );
    }
  }

  private async totals(em: EntityManager): Promise<ImportSummary['totals']> {
    const [row] = await em.query<ImportSummary['totals'][]>(`
      SELECT (SELECT count(*) FROM categories)::int    AS categories,
             (SELECT count(*) FROM subcategories)::int AS subcategories,
             (SELECT count(*) FROM products)::int      AS products,
             (SELECT count(*) FROM users)::int         AS users`);
    return row;
  }
}
