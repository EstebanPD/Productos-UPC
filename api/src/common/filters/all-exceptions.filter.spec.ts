import { ArgumentsHost, NotFoundException } from '@nestjs/common';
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
    filter.catch(
      new Error('password authentication failed for user "prueba"'),
      h,
    );
    expect(res.status).toHaveBeenCalledWith(500);
    const body = res.json.mock.calls[0][0];
    expect(JSON.stringify(body)).not.toContain('password');
    expect(body.errorId).toMatch(/^[0-9a-f-]{36}$/);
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
