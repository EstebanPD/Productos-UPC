import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { DataSource } from 'typeorm';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { buildValidationPipe } from './common/validation';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.use(helmet());
  // CORS solo para el origen del Front (no "*"): ver ia/decisiones.md.
  const origins = (process.env.CORS_ORIGIN ?? 'http://localhost:3001')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  app.enableCors({
    origin: origins,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });
  app.useGlobalPipes(buildValidationPipe());
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableShutdownHooks();

  // Las migraciones las aplica el worker. Si falta alguna, avisar claro al
  // arrancar en lugar de fallar después con un 500 por una columna inexistente.
  if (await app.get(DataSource).showMigrations()) {
    Logger.warn(
      'Hay migraciones pendientes. Corre el worker (docker compose run --rm csv-worker, o npm run worker:dev) antes de usar la API.',
      'Bootstrap',
    );
  }

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  Logger.log(`API escuchando en http://localhost:${port}`, 'Bootstrap');
}
void bootstrap();
