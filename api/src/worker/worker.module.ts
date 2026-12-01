import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { buildDataSourceOptions } from '../config/database.config';
import { ImportModule } from '../import/import.module';

/** Módulo mínimo del worker: solo base de datos y carga del CSV, sin HTTP. */
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({ useFactory: () => buildDataSourceOptions() }),
    ImportModule,
  ],
})
export class WorkerModule {}
