import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { InjectRepository } from '@nestjs/typeorm';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import type { AuthUser, JwtPayload } from './auth.types';
import { JWT_AUDIENCE, JWT_ISSUER } from './auth.constants';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {
    super({
      // El token solo se acepta en el header Authorization (nunca en URL ni body).
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      // El secreto vive solo en el servidor; nunca se recibe del cliente.
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
      algorithms: ['HS256'],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      ignoreExpiration: false,
    });
  }

  /**
   * Un token firmado no basta: el usuario debe seguir existiendo y el token debe
   * ser posterior al último cambio de contraseña. Así, eliminar un manager o
   * cambiarle la clave corta sus sesiones al instante. El rol y el usuario salen
   * de la base, no del token, por si cambiaron después de emitirlo.
   */
  async validate(payload: JwtPayload & { iat?: number }): Promise<AuthUser> {
    const user = await this.users.findOne({ where: { id: payload.sub } });
    const changedAt = user?.passwordChangedAt?.getTime();
    const issuedAt = (payload.iat ?? 0) * 1000;
    // iat tiene precisión de segundos: ante la duda (mismo segundo) se rechaza.
    if (!user || (changedAt && issuedAt < changedAt)) {
      throw new UnauthorizedException('La sesión ya no es válida');
    }
    return { id: user.id, username: user.username, role: user.role };
  }
}
