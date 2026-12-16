import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';
import { timingSafeEqual } from 'node:crypto';

/**
 * Cuenta el límite de peticiones por la IP de la persona. Quien llama a la API
 * es el servidor de Next, así que sin esto todos los usuarios compartirían un
 * mismo límite. La IP reenviada solo se acepta si llega con INTERNAL_API_KEY:
 * de lo contrario, cualquiera podría inventarla para saltarse el límite.
 */
@Injectable()
export class ClientThrottlerGuard extends ThrottlerGuard {
  protected getTracker(req: Request): Promise<string> {
    const clientIp = req.header('x-client-ip');
    const trusted = isInternalKey(req.header('x-internal-key'));
    return Promise.resolve(
      trusted && clientIp ? clientIp : (req.ip ?? 'desconocida'),
    );
  }
}

function isInternalKey(received: string | undefined): boolean {
  const expected = process.env.INTERNAL_API_KEY;
  if (!expected || !received) return false;
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
