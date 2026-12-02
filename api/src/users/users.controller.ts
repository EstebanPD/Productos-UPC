import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Put,
} from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { CreateUserDto, PasswordDto, UsernameDto } from './dto/user.dto';
import { Role } from './entities/user.entity';
import { UsersService } from './users.service';

const idPipe = new ParseIntPipe({
  exceptionFactory: () =>
    new BadRequestException('El Id debe ser un número entero'),
});

/** Todo el módulo es solo para admin y solo gestiona usuarios con rol manager. */
@Controller('users')
@Roles(Role.Admin)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  list() {
    return this.users.listManagers();
  }

  @Post()
  create(@Body() dto: CreateUserDto) {
    return this.users.create(dto);
  }

  /** Cambia el usuario (correo). La contraseña tiene su propio endpoint. */
  @Put(':id')
  rename(@Param('id', idPipe) id: number, @Body() dto: UsernameDto) {
    return this.users.rename(id, dto);
  }

  @Put(':id/password')
  @HttpCode(204)
  changePassword(@Param('id', idPipe) id: number, @Body() dto: PasswordDto) {
    return this.users.changePassword(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', idPipe) id: number) {
    return this.users.remove(id);
  }
}
