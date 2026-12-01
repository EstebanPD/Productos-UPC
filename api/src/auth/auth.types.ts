import type { Role } from '../users/entities/user.entity';

export interface JwtPayload {
  sub: number;
  username: string;
  role: Role;
}

export interface AuthUser {
  id: number;
  username: string;
  role: Role;
}
