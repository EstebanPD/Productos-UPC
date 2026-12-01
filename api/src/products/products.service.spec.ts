import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import type { AuthUser } from '../auth/auth.types';
import { CatalogService } from '../catalog/catalog.service';
import { Role } from '../users/entities/user.entity';
import { ProductsService } from './products.service';

const admin: AuthUser = {
  id: 1,
  username: 'admin@prueba.local',
  role: Role.Admin,
};
const dto = {
  upcCode: '012345678905',
  upcDescription: 'Leche',
  categoryCode: 'LAC',
  subCategoryCode: 'LAC-LEC',
};

const stored = {
  id: 7,
  sourceId: null,
  upcCode: '012345678905',
  upcDescription: 'Leche',
  subcategoryCode: 'LAC-LEC',
  subcategory: { code: 'LAC-LEC', categoryCode: 'LAC' },
  dateAdded: new Date('2026-01-01T00:00:00Z'),
  updatedDate: new Date('2026-01-02T00:00:00Z'),
  addedBy: 'a',
  modifiedBy: 'b',
};

function setup() {
  const repo = {
    find: jest.fn(),
    findOne: jest.fn(),
    exists: jest.fn().mockResolvedValue(false),
    create: jest.fn((x) => x),
    save: jest.fn(async (x) => ({ ...x, id: 7 })),
    delete: jest.fn(),
  };
  const catalog = {
    assertSubcategoryBelongs: jest.fn().mockResolvedValue(undefined),
  };
  const service = new ProductsService(
    repo as never,
    catalog as unknown as CatalogService,
  );
  return { repo, catalog, service };
}

describe('ProductsService', () => {
  it('crea el producto con auditoría del servidor (usuario del token y hora UTC)', async () => {
    const { repo, service } = setup();
    repo.findOne.mockResolvedValue(stored);
    await service.create(dto, admin);
    const created = repo.create.mock.calls[0][0];
    expect(created.addedBy).toBe(admin.username);
    expect(created.modifiedBy).toBe(admin.username);
    expect(created.dateAdded).toBeInstanceOf(Date);
  });

  it('rechaza un UPC repetido con 409', async () => {
    const { repo, service } = setup();
    repo.exists.mockResolvedValue(true);
    await expect(service.create(dto, admin)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('traduce la violación de unicidad de la base (carrera) a 409', async () => {
    const { repo, service } = setup();
    const err = new QueryFailedError(
      'INSERT',
      [],
      Object.assign(new Error('dup'), { code: '23505' }),
    );
    repo.save.mockRejectedValue(err);
    await expect(service.create(dto, admin)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('propaga el 400 si la SubCategoría no pertenece a la Categoría', async () => {
    const { catalog, service } = setup();
    catalog.assertSubcategoryBelongs.mockRejectedValue(
      new BadRequestException('x'),
    );
    await expect(service.create(dto, admin)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('responde 404 al consultar, editar o eliminar un Id inexistente', async () => {
    const { repo, service } = setup();
    repo.findOne.mockResolvedValue(null);
    repo.delete.mockResolvedValue({ affected: 0 });
    await expect(service.findOne(99)).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.update(99, dto, admin)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(service.remove(99)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('devuelve fechas en UTC ISO 8601 sin milisegundos', async () => {
    const { repo, service } = setup();
    repo.findOne.mockResolvedValue(stored);
    const p = await service.findOne(7);
    expect(p.dateAdded).toBe('2026-01-01T00:00:00Z');
    expect(p.categoryCode).toBe('LAC');
  });
});
