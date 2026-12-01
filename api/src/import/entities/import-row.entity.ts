import { Column, Entity, PrimaryGeneratedColumn, Unique } from 'typeorm';

export type ImportRowStatus =
  'imported' | 'already_loaded' | 'duplicate' | 'rejected';

/**
 * Staging: guarda TODAS las filas del CSV tal como vienen (fuente oficial),
 * con el resultado de validarlas. Ninguna fila se pierde aunque sea rechazada.
 */
@Entity({ name: 'import_rows' })
@Unique('uq_import_rows_file_line', ['fileSha256', 'lineNumber'])
export class ImportRow {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'file_sha256', type: 'char', length: 64 })
  fileSha256!: string;

  @Column({ name: 'line_number', type: 'int' })
  lineNumber!: number;

  @Column({ name: 'raw_line', type: 'text' })
  rawLine!: string;

  @Column({ name: 'raw_fields', type: 'jsonb' })
  rawFields!: string[];

  @Column({ type: 'varchar', length: 20 })
  status!: ImportRowStatus;

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  errors!: string[];

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  warnings!: string[];

  @Column({ name: 'last_run_id', type: 'int' })
  lastRunId!: number;
}
