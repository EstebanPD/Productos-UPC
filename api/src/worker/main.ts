import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { resolve } from 'node:path';
import { DataSource } from 'typeorm';
import { ImportService, ImportSummary } from '../import/import.service';
import { WorkerModule } from './worker.module';

/**
 * Worker de procesamiento del CSV. Corre una vez y termina:
 *   1. Aplica las migraciones pendientes.
 *   2. Carga el CSV (idempotente) y crea los usuarios iniciales.
 *   3. Imprime el resumen y sale con código 0 (o 1 si falla).
 */
async function bootstrap(): Promise<void> {
  const logger = new Logger('CsvWorker');
  const app = await NestFactory.createApplicationContext(WorkerModule, {
    logger: ['log', 'warn', 'error'],
  });
  try {
    const dataSource = app.get(DataSource);
    const migrations = await dataSource.runMigrations({ transaction: 'each' });
    logger.log(`Migraciones aplicadas: ${migrations.length}`);

    const csvPath = resolve(process.env.CSV_PATH ?? '../data/productos.csv');
    logger.log(`Procesando ${csvPath}`);
    const summary = await app.get(ImportService).run(csvPath);
    printSummary(summary);
  } finally {
    await app.close();
  }
}

function printSummary(s: ImportSummary): void {
  const out = [
    '',
    '================ RESUMEN DE LA CARGA ================',
    `Archivo:            ${s.file} (sha256 ${s.fileSha256.slice(0, 12)}…)`,
    `Filas leídas:       ${s.rowsRead}`,
    `  Nuevas:           ${s.imported}`,
    `  Ya cargadas:      ${s.alreadyLoaded}`,
    `  Duplicadas:       ${s.duplicates}`,
    `  Rechazadas:       ${s.rejected}`,
    `  Con advertencias: ${s.rowsWithWarnings}`,
    '--- Totales en la base ---',
    `Categorías:         ${s.totals.categories}`,
    `SubCategorías:      ${s.totals.subcategories}`,
    `Productos:          ${s.totals.products}`,
    `Usuarios:           ${s.totals.users}`,
  ];
  if (s.rejectedRows.length) {
    out.push('--- Filas rechazadas (quedan guardadas en import_rows) ---');
    for (const r of s.rejectedRows)
      out.push(`  línea ${r.line} (Id ${r.sourceId}): ${r.errors.join('; ')}`);
  }
  if (s.warningRows.length) {
    out.push('--- Advertencias ---');
    for (const r of s.warningRows)
      out.push(
        `  línea ${r.line} (Id ${r.sourceId}): ${r.warnings.join('; ')}`,
      );
  }
  out.push('=====================================================', '');
  console.log(out.join('\n'));
}

bootstrap().catch((err: unknown) => {
  new Logger('CsvWorker').error(err instanceof Error ? err.stack : String(err));
  process.exit(1);
});
