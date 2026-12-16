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
import { QueryFailedError } from 'typeorm';

/** Errores de PostgreSQL causados por el valor recibido, no por un fallo del servidor. */
const PG_BAD_INPUT = new Set([
  '22003', // número fuera de rango (por ejemplo, un id enorme)
  '22021', // carácter no válido en UTF-8 (por ejemplo, un byte nulo)
]);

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

    if (
      exception instanceof QueryFailedError &&
      PG_BAD_INPUT.has((exception.driverError as { code?: string })?.code ?? '')
    ) {
      res.status(HttpStatus.BAD_REQUEST).json({
        statusCode: HttpStatus.BAD_REQUEST,
        error: 'Bad Request',
        message: 'La petición contiene un valor no válido',
      });
      return;
    }

    if (isPayloadTooLarge(exception)) {
      res.status(HttpStatus.PAYLOAD_TOO_LARGE).json({
        statusCode: HttpStatus.PAYLOAD_TOO_LARGE,
        error: 'Payload Too Large',
        message: 'La petición es demasiado grande',
      });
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

/** body-parser lanza un error propio, no una HttpException, si el body supera el límite. */
function isPayloadTooLarge(exception: unknown): boolean {
  return (
    exception instanceof Error &&
    (exception as Error & { type?: string }).type === 'entity.too.large'
  );
}
