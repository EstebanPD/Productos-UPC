import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { buildDataSourceOptions } from '../config/database.config';

// Usado por el CLI de TypeORM (npm run migration:run / migration:revert).
export default new DataSource(buildDataSourceOptions());
