import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { QueryFailedError, Repository } from 'typeorm';
import { toIsoUtc } from '../common/utils/date.util';
import type { CreateUserDto, PasswordDto, UsernameDto } from './dto/user.dto';
import { Role, User } from './entities/user.entity';

const BCRYPT_ROUNDS = 12;

export interface UserResponse {
  id: number;
  username: string;
  role: Role;
  createdAt: string;
  passwordChangedAt: string | null;
}

/**
 * Administración de usuarios desde el Front. Solo gestiona managers: el rol
 * admin no se crea, no se edita y no se borra desde aquí, así un admin no puede
 * quitarse el acceso a sí mismo ni a otro admin. Nunca se devuelve el hash.
 */
@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async listManagers(): Promise<UserResponse[]> {
    const rows = await this.users.find({
      where: { role: Role.Manager },
      order: { username: 'ASC' },
    });
    return rows.map(toResponse);
  }

  async create(dto: CreateUserDto): Promise<UserResponse> {
    assertPasswordNotUsername(dto.password, dto.username);
    await this.assertUsernameFree(dto.username);
    const user = this.users.create({
      username: dto.username,
      passwordHash: await bcrypt.hash(dto.password, BCRYPT_ROUNDS),
      role: Role.Manager,
    });
    const saved = await this.saveHandlingConflicts(user);
    return toResponse(await this.managerOrFail(saved.id));
  }

  async rename(id: number, dto: UsernameDto): Promise<UserResponse> {
    const user = await this.managerOrFail(id);
    if (user.username !== dto.username) {
      await this.assertUsernameFree(dto.username);
      user.username = dto.username;
      await this.saveHandlingConflicts(user);
    }
    return toResponse(user);
  }

  /** Cambiar la contraseña invalida los tokens que el manager ya tenía. */
  async changePassword(id: number, dto: PasswordDto): Promise<void> {
    const user = await this.managerOrFail(id);
    assertPasswordNotUsername(dto.password, user.username);
    await this.users.update(
      { id },
      {
        passwordHash: await bcrypt.hash(dto.password, BCRYPT_ROUNDS),
        passwordChangedAt: new Date(),
      },
    );
  }

  async remove(id: number): Promise<void> {
    await this.managerOrFail(id);
    await this.users.delete({ id, role: Role.Manager });
  }

  /** Solo managers: un admin responde 404 igual que un id que no existe. */
  private async managerOrFail(id: number): Promise<User> {
    const user = await this.users.findOne({
      where: { id, role: Role.Manager },
    });
    if (!user)
      throw new NotFoundException(`El usuario manager con Id ${id} no existe`);
    return user;
  }

  private async assertUsernameFree(username: string): Promise<void> {
    if (await this.users.exists({ where: { username } }))
      throw usernameConflict(username);
  }

  private async saveHandlingConflicts(user: User): Promise<User> {
    try {
      return await this.users.save(user);
    } catch (err) {
      if (
        err instanceof QueryFailedError &&
        (err.driverError as { code?: string })?.code === '23505'
      ) {
        throw usernameConflict(user.username);
      }
      throw err;
    }
  }
}

/** Evita la clave más obvia: que contenga el propio usuario (parte antes de la @). */
function assertPasswordNotUsername(password: string, username: string) {
  const local = username.split('@')[0];
  if (local.length >= 4 && password.toLowerCase().includes(local)) {
    const message = 'La contraseña no puede contener el usuario';
    throw new BadRequestException({
      error: 'Bad Request',
      message,
      errors: [{ field: 'password', messages: [message] }],
    });
  }
}

function usernameConflict(username: string): ConflictException {
  const message = `El usuario ${username} ya existe`;
  return new ConflictException({
    error: 'Conflict',
    message,
    errors: [{ field: 'username', messages: [message] }],
  });
}

function toResponse(u: User): UserResponse {
  return {
    id: u.id,
    username: u.username,
    role: u.role,
    createdAt: toIsoUtc(u.createdAt),
    passwordChangedAt: u.passwordChangedAt
      ? toIsoUtc(u.passwordChangedAt)
      : null,
  };
}
