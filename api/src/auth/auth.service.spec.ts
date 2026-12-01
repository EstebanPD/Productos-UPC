import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Role } from '../users/entities/user.entity';
import { JWT_AUDIENCE, JWT_ISSUER } from './auth.constants';
import { AuthService } from './auth.service';

const SECRET = 'test-secret-de-al-menos-32-caracteres!!';

async function setup(user: unknown) {
  const qb = {
    addSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    getOne: jest.fn().mockResolvedValue(user),
  };
  const repo = { createQueryBuilder: jest.fn(() => qb) };
  const jwt = new JwtService({
    secret: SECRET,
    signOptions: {
      algorithm: 'HS256',
      expiresIn: '8h',
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    },
  });
  return { service: new AuthService(repo as never, jwt), jwt };
}

describe('AuthService.login', () => {
  const hash = bcrypt.hashSync('Admin123!', 4);
  const admin = {
    id: 1,
    username: 'admin@prueba.local',
    role: Role.Admin,
    passwordHash: hash,
  };

  it('devuelve un JWT HS256 con el rol y con expiración', async () => {
    const { service, jwt } = await setup(admin);
    const res = await service.login('admin@prueba.local', 'Admin123!');
    const [header] = res.accessToken.split('.');
    expect(JSON.parse(Buffer.from(header, 'base64url').toString()).alg).toBe(
      'HS256',
    );
    const payload = await jwt.verifyAsync(res.accessToken, { secret: SECRET });
    expect(payload).toMatchObject({ sub: 1, role: 'admin' });
    expect(payload.exp).toBeGreaterThan(payload.iat);
    expect(res.user).toEqual({ username: 'admin@prueba.local', role: 'admin' });
  });

  it('responde 401 genérico si la contraseña es incorrecta', async () => {
    const { service } = await setup(admin);
    await expect(service.login('admin@prueba.local', 'mala')).rejects.toThrow(
      new UnauthorizedException('Usuario o contraseña incorrectos'),
    );
  });

  it('responde el mismo 401 si el usuario no existe (no revela qué usuarios existen)', async () => {
    const { service } = await setup(null);
    await expect(service.login('nadie@prueba.local', 'x')).rejects.toThrow(
      new UnauthorizedException('Usuario o contraseña incorrectos'),
    );
  });
});
