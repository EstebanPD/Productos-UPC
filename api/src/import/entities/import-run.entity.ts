import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'import_runs' })
export class ImportRun {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'file_name', type: 'varchar', length: 255 })
  fileName!: string;

  @Column({ name: 'file_sha256', type: 'char', length: 64 })
  fileSha256!: string;

  @Column({ name: 'started_at', type: 'timestamptz', default: () => 'now()' })
  startedAt!: Date;

  @Column({ name: 'finished_at', type: 'timestamptz', nullable: true })
  finishedAt!: Date | null;

  @Column({ type: 'jsonb', nullable: true })
  summary!: Record<string, unknown> | null;
}
