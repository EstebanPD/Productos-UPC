import type { Request } from 'express';
import { ClientThrottlerGuard } from './client-throttler.guard';

const KEY = 'clave-interna-de-prueba';

function tracker(headers: Record<string, string>): Promise<string> {
  const req = { ip: '10.0.0.1', header: (n: string) => headers[n] };
  const guard = Object.create(
    ClientThrottlerGuard.prototype,
  ) as ClientThrottlerGuard;
  return guard['getTracker'](req as unknown as Request);
}

describe('ClientThrottlerGuard', () => {
  beforeEach(() => (process.env.INTERNAL_API_KEY = KEY));
  afterEach(() => delete process.env.INTERNAL_API_KEY);

  it('usa la IP reenviada por el Front si trae la clave interna', async () => {
    await expect(
      tracker({ 'x-client-ip': '200.1.1.1', 'x-internal-key': KEY }),
    ).resolves.toBe('200.1.1.1');
  });

  it('ignora la IP reenviada sin la clave o con una incorrecta', async () => {
    await expect(tracker({ 'x-client-ip': '200.1.1.1' })).resolves.toBe(
      '10.0.0.1',
    );
    await expect(
      tracker({ 'x-client-ip': '200.1.1.1', 'x-internal-key': 'otra' }),
    ).resolves.toBe('10.0.0.1');
  });

  it('ignora la IP reenviada si la API no tiene clave configurada', async () => {
    delete process.env.INTERNAL_API_KEY;
    await expect(
      tracker({ 'x-client-ip': '200.1.1.1', 'x-internal-key': '' }),
    ).resolves.toBe('10.0.0.1');
  });
});
