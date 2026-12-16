import { ArgumentsHost, NotFoundException } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { AllExceptionsFilter } from './all-exceptions.filter';

function host() {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  const h = {
    switchToHttp: () => ({
      getResponse: () => res,
      getRequest: () => ({ method: 'GET', originalUrl: '/x' }),
    }),
  } as unknown as ArgumentsHost;
  return { res, h };
}

describe('AllExceptionsFilter', () => {
  const filter = new AllExceptionsFilter();
  beforeAll(() =>
    jest.spyOn(console, 'error').mockImplementation(() => undefined),
  );

  it('no expone el detalle técnico de un error inesperado, solo un errorId', () => {
    const { res, h } = host();
    jest.spyOn(filter['logger'], 'error').mockImplementation(() => undefined);
    filter.catch(new Error('password authentication failed for user "upc"'), h);
    expect(res.status).toHaveBeenCalledWith(500);
    const body = res.json.mock.calls[0][0];
    expect(JSON.stringify(body)).not.toContain('password');
    expect(body.errorId).toMatch(/^[0-9a-f-]{36}$/);
  });

  it.each(['22003', '22021'])(
    'responde 400 si PostgreSQL rechaza el valor recibido (%s)',
    (code) => {
      const { res, h } = host();
      const driverError = Object.assign(new Error('pg'), { code });
      filter.catch(new QueryFailedError('SELECT 1', [], driverError), h);
      expect(res.status).toHaveBeenCalledWith(400);
    },
  );

  it('responde 413 si el body es demasiado grande', () => {
    const { res, h } = host();
    filter.catch(
      Object.assign(new Error('too large'), { type: 'entity.too.large' }),
      h,
    );
    expect(res.status).toHaveBeenCalledWith(413);
  });

  it('mantiene los errores HTTP esperados', () => {
    const { res, h } = host();
    filter.catch(new NotFoundException('El producto con Id 9 no existe'), h);
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json.mock.calls[0][0].message).toBe(
      'El producto con Id 9 no existe',
    );
  });
});
