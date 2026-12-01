import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { randomUUID } from 'node:crypto';

/**
 * Manejo centralizado de errores.
 *
 * Los errores HTTP esperados (400, 401, 403, 404, 409…) se devuelven tal cual.
 * Los inesperados (500) NO exponen el mensaje técnico, la pila ni detalles de la
 * base al cliente (OWASP A05 / CWE-209): se registran completos en el log del
 * servidor con un `errorId` y el cliente recibe solo ese `errorId`, que soporte
 * usa para encontrar el detalle.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const payload =
        typeof body === 'string'
          ? { statusCode: status, message: body }
          : { statusCode: status, ...(body as Record<string, unknown>) };
      res.status(status).json(payload);
      return;
    }

    const errorId = randomUUID();
    this.logger.error(
      `[${errorId}] ${req.method} ${req.originalUrl}: ${
        exception instanceof Error ? exception.stack : String(exception)
      }`,
    );
    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'Internal Server Error',
      message: 'Ocurrió un error inesperado. Comparte el errorId con soporte.',
      errorId,
    });
  }
}
