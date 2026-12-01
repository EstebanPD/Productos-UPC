import { ArgumentMetadata, BadRequestException } from '@nestjs/common';
import { buildValidationPipe } from '../../common/validation';
import { CreateProductDto } from './create-product.dto';

const pipe = buildValidationPipe();
const meta: ArgumentMetadata = { type: 'body', metatype: CreateProductDto };

async function errorsFor(body: unknown) {
  try {
    await pipe.transform(body, meta);
    return null;
  } catch (e) {
    expect(e).toBeInstanceOf(BadRequestException);
    return (e as BadRequestException).getResponse() as {
      errors: { field: string; messages: string[] }[];
    };
  }
}

describe('CreateProductDto (campos obligatorios)', () => {
  it('exige upcCode, categoryCode y subCategoryCode', async () => {
    const res = await errorsFor({});
    expect(res?.errors.map((e) => e.field)).toEqual([
      'upcCode',
      'categoryCode',
      'subCategoryCode',
    ]);
  });

  it('exige que el UPC tenga 12 dígitos', async () => {
    const res = await errorsFor({
      upcCode: '123',
      categoryCode: 'LAC',
      subCategoryCode: 'LAC-LEC',
    });
    expect(res?.errors).toEqual([
      {
        field: 'upcCode',
        messages: ['upcCode debe tener exactamente 12 dígitos'],
      },
    ]);
  });

  it('no acepta campos de auditoría enviados por el cliente', async () => {
    const res = await errorsFor({
      upcCode: '123456789012',
      categoryCode: 'LAC',
      subCategoryCode: 'LAC-LEC',
      addedBy: 'otro',
    });
    expect(res?.errors[0].field).toBe('addedBy');
  });

  it('normaliza códigos y acepta un producto válido', async () => {
    const dto = await pipe.transform(
      {
        upcCode: ' 012345678905 ',
        categoryCode: 'lac',
        subCategoryCode: 'lac-lec',
      },
      meta,
    );
    expect(dto).toMatchObject({
      upcCode: '012345678905',
      categoryCode: 'LAC',
      subCategoryCode: 'LAC-LEC',
    });
  });
});
