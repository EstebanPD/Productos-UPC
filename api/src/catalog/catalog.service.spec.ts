import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { CatalogService } from './catalog.service';

function setup() {
  const manager = { count: jest.fn().mockResolvedValue(0) };
  const categories = {
    findOne: jest.fn().mockResolvedValue({ code: 'LAC', name: null }),
    exists: jest.fn().mockResolvedValue(false),
    insert: jest.fn(),
    save: jest.fn(async (x) => x),
    delete: jest.fn(),
    manager,
  };
  const subcategories = {
    findOne: jest
      .fn()
      .mockResolvedValue({ code: 'LAC-LEC', categoryCode: 'LAC', name: null }),
    exists: jest.fn().mockResolvedValue(false),
    insert: jest.fn(),
    save: jest.fn(async (x) => x),
    delete: jest.fn(),
    count: jest.fn().mockResolvedValue(0),
  };
  const service = new CatalogService(
    categories as never,
    subcategories as never,
  );
  return { categories, subcategories, manager, service };
}

describe('CatalogService (administración)', () => {
  it('crea una Categoría nueva en la misma tabla que las del CSV', async () => {
    const { categories, service } = setup();
    await expect(
      service.createCategory({ code: 'BEB', name: 'Bebidas' }),
    ).resolves.toEqual({ code: 'BEB', name: 'Bebidas', subcategories: [] });
    expect(categories.insert).toHaveBeenCalledWith({
      code: 'BEB',
      name: 'Bebidas',
    });
  });

  it('responde 409 si el código de Categoría ya existe', async () => {
    const { categories, service } = setup();
    categories.exists.mockResolvedValue(true);
    await expect(
      service.createCategory({ code: 'LAC', name: 'Lácteos' }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(categories.insert).not.toHaveBeenCalled();
  });

  it('anida la SubCategoría bajo su Categoría', async () => {
    const { subcategories, service } = setup();
    await service.createSubcategory('lac', {
      code: 'LAC-QSO',
      name: 'Quesos',
    });
    expect(subcategories.insert).toHaveBeenCalledWith({
      code: 'LAC-QSO',
      name: 'Quesos',
      categoryCode: 'LAC',
    });
  });

  it('rechaza (400) una SubCategoría cuyo código no empieza por el de la Categoría', async () => {
    const { subcategories, service } = setup();
    await expect(
      service.createSubcategory('LAC', { code: 'BEB-JUG', name: 'Jugos' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(subcategories.insert).not.toHaveBeenCalled();
  });

  it('responde 404 al anidar en una Categoría que no existe', async () => {
    const { categories, service } = setup();
    categories.findOne.mockResolvedValue(null);
    await expect(
      service.createSubcategory('XXX', { code: 'XXX-A', name: 'A' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('no borra una Categoría que todavía tiene SubCategorías (409)', async () => {
    const { subcategories, categories, service } = setup();
    subcategories.count.mockResolvedValue(2);
    await expect(service.removeCategory('LAC')).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(categories.delete).not.toHaveBeenCalled();
  });

  it('no borra una SubCategoría con productos (409) y sí una vacía', async () => {
    const { manager, subcategories, service } = setup();
    manager.count.mockResolvedValueOnce(3);
    await expect(service.removeSubcategory('LAC-LEC')).rejects.toBeInstanceOf(
      ConflictException,
    );
    await service.removeSubcategory('LAC-LEC');
    expect(subcategories.delete).toHaveBeenCalledWith({ code: 'LAC-LEC' });
  });

  it('renombrar cambia solo el nombre, nunca el código', async () => {
    const { subcategories, service } = setup();
    await expect(
      service.renameSubcategory('lac-lec', { name: 'Leches' }),
    ).resolves.toEqual({
      code: 'LAC-LEC',
      name: 'Leches',
      categoryCode: 'LAC',
    });
    expect(subcategories.save).toHaveBeenCalled();
  });
});
