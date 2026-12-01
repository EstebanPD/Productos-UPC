import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { CurrentUser } from './decorators/current-user.decorator';
import { Public } from './decorators/public.decorator';
import { LoginDto } from './dto/login.dto';
import type { AuthUser } from './auth.types';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /**
   * Login por POST con credenciales en el body: nunca en la URL, porque la URL
   * queda en logs, historial y proxies (ver ia/decisiones.md).
   * Limitado a 5 intentos por minuto por IP contra fuerza bruta.
   */
  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('login')
  @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto.username, dto.password);
  }

  /**
   * El PDF pide GET /auth/login?username=&password=. No se implementa: dejaría
   * la contraseña en la URL. Se responde 405 indicando el método correcto, sin
   * leer ni registrar los parámetros.
   */
  @Public()
  @Get('login')
  loginWithGet(): never {
    throw new HttpException(
      {
        statusCode: HttpStatus.METHOD_NOT_ALLOWED,
        error: 'Method Not Allowed',
        message:
          'Usa POST /auth/login con { "username", "password" } en el body',
      },
      HttpStatus.METHOD_NOT_ALLOWED,
    );
  }

  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user);
  }
}
