import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { Role } from './entities/user.entity';
import { UsersService } from './users.service';

const manager = {
  id: 5,
  username: 'ana@prueba.local',
  role: Role.Manager,
  createdAt: new Date('2026-12-01T10:00:00Z'),
  passwordChangedAt: null,
};

function setup() {
  const repo = {
    find: jest.fn().mockResolvedValue([manager]),
    findOne: jest.fn().mockResolvedValue({ ...manager }),
    exists: jest.fn().mockResolvedValue(false),
    create: jest.fn((x) => x),
    save: jest.fn(async (x) => ({ ...x, id: 5 })),
    update: jest.fn(),
    delete: jest.fn(),
  };
  return { repo, service: new UsersService(repo as never) };
}

describe('UsersService', () => {
  it('crea siempre con rol manager y guarda la contraseña con bcrypt', async () => {
    const { repo, service } = setup();
    await service.create({
      username: 'luis@prueba.local',
      password: 'una-clave-larga',
    });
    const created = repo.create.mock.calls[0][0];
    expect(created.role).toBe(Role.Manager);
    expect(created.passwordHash).not.toContain('una-clave-larga');
    expect(await bcrypt.compare('una-clave-larga', created.passwordHash)).toBe(
      true,
    );
  });

  it('nunca devuelve el hash', async () => {
    const { service } = setup();
    const [row] = await service.listManagers();
    expect(row).not.toHaveProperty('passwordHash');
    expect(row.createdAt).toBe('2026-12-01T10:00:00Z');
  });

  it('responde 409 si el usuario ya existe', async () => {
    const { repo, service } = setup();
    repo.exists.mockResolvedValue(true);
    await expect(
      service.create({
        username: 'ana@prueba.local',
        password: 'otra-clave-larga',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rechaza una contraseña que contiene el usuario', async () => {
    const { service } = setup();
    await expect(
      service.create({
        username: 'luis@prueba.local',
        password: 'luis12345678',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('no toca administradores: un admin responde 404 como si no existiera', async () => {
    const { repo, service } = setup();
    repo.findOne.mockResolvedValue(null);
    await expect(service.remove(1)).rejects.toBeInstanceOf(NotFoundException);
    expect(repo.delete).not.toHaveBeenCalled();
    expect(repo.findOne).toHaveBeenCalledWith({
      where: { id: 1, role: Role.Manager },
    });
  });

  it('cambiar la contraseña marca la fecha para invalidar sesiones previas', async () => {
    const { repo, service } = setup();
    await service.changePassword(5, { password: 'clave-nueva-123' });
    const [, changes] = repo.update.mock.calls[0];
    expect(changes.passwordChangedAt).toBeInstanceOf(Date);
    expect(await bcrypt.compare('clave-nueva-123', changes.passwordHash)).toBe(
      true,
    );
  });
});
