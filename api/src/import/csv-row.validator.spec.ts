import {
  repairExtraColumn,
  sameProductData,
  validateCsvRow,
} from './csv-row.validator';

const row = (overrides: Partial<Record<number, string>> = {}) => {
  const base = [
    '1',
    'Leche Entera 1L',
    '778100434956',
    'LAC',
    'LAC-LEC',
    '2026-01-19T13:52:50Z',
    '2026-01-31T14:36:50Z',
    'mrivera',
    'kmartinez',
  ];
  Object.entries(overrides).forEach(
    ([i, v]) => (base[Number(i)] = v as string),
  );
  return base;
};

describe('validateCsvRow', () => {
  it('acepta una fila válida y la normaliza', () => {
    const r = validateCsvRow(row());
    expect(r.errors).toEqual([]);
    expect(r.data).toMatchObject({
      sourceId: 1,
      upcCode: '778100434956',
      subcategoryCode: 'LAC-LEC',
    });
    expect(r.data?.dateAdded.toISOString()).toBe('2026-01-19T13:52:50.000Z');
  });

  it('conserva los ceros a la izquierda del UPC', () => {
    expect(validateCsvRow(row({ 2: '010433218194' })).data?.upcCode).toBe(
      '010433218194',
    );
  });

  it.each([
    ['10433218194', /11 dígitos/],
    ['4.24E+11', /notación científica/],
    ['32871O122691', /no numéricos/],
    ['', /UpcCode vacío/],
  ])('rechaza el UPC "%s"', (upc, msg) => {
    const r = validateCsvRow(row({ 2: upc }));
    expect(r.data).toBeNull();
    expect(r.errors.join(' ')).toMatch(msg);
  });

  it('recorta espacios del UPC y lo advierte', () => {
    const r = validateCsvRow(row({ 2: ' 863794026546 ' }));
    expect(r.data?.upcCode).toBe('863794026546');
    expect(r.warnings.join(' ')).toMatch(/espacios/);
  });

  it('normaliza códigos en minúsculas', () => {
    const r = validateCsvRow(row({ 3: 'lac', 4: 'lac-yog' }));
    expect(r.data).toMatchObject({
      categoryCode: 'LAC',
      subcategoryCode: 'LAC-YOG',
    });
  });

  it('rechaza una SubCategoría que no pertenece a la Categoría', () => {
    const r = validateCsvRow(row({ 3: 'BEB', 4: 'LAC-LEC' }));
    expect(r.data).toBeNull();
    expect(r.errors).toContain(
      'La SubCategoría LAC-LEC no pertenece a la Categoría BEB',
    );
  });

  it.each([
    [3, 'CategoryCode es obligatorio'],
    [4, 'SubCategoryCode es obligatorio'],
  ])('rechaza la columna %i vacía', (col, msg) => {
    expect(validateCsvRow(row({ [col]: '' })).errors).toContain(msg);
  });

  it('rechaza fechas que no están en UTC ISO 8601', () => {
    const r = validateCsvRow(row({ 5: '15/03/2026 10:00' }));
    expect(r.data).toBeNull();
    expect(r.errors.join(' ')).toMatch(/DateAdded/);
  });

  it('advierte (sin rechazar) si la modificación es anterior al alta', () => {
    const r = validateCsvRow(
      row({ 5: '2026-06-20T10:00:00Z', 6: '2026-01-05T09:00:00Z' }),
    );
    expect(r.data).not.toBeNull();
    expect(r.warnings.join(' ')).toMatch(/anterior/);
  });

  it('advierte si la descripción está vacía, pero la carga', () => {
    const r = validateCsvRow(row({ 1: '' }));
    expect(r.data?.upcDescription).toBeNull();
    expect(r.warnings).toContain('UpcDescription vacío');
  });

  it('repara una descripción con coma sin comillas', () => {
    const fields = [
      '118',
      'Cereal Maíz Azucarado 500g',
      ' Pack 2',
      ...row().slice(2),
    ];
    const r = validateCsvRow(fields);
    expect(r.data?.upcDescription).toBe('Cereal Maíz Azucarado 500g, Pack 2');
  });

  it('rechaza filas con columnas de más que no se pueden reparar', () => {
    expect(
      repairExtraColumn(['1', 'a', 'b', 'no-upc', ...row().slice(3)]),
    ).toBeNull();
    expect(validateCsvRow(['1', '2']).errors[0]).toMatch(/2 columnas/);
  });
});

describe('sameProductData', () => {
  it('distingue duplicado exacto de UPC repetido con otros datos', () => {
    const a = validateCsvRow(row()).data!;
    const b = validateCsvRow(row({ 0: '99' })).data!;
    const c = validateCsvRow(row({ 1: 'Otro nombre' })).data!;
    expect(sameProductData(a, b)).toBe(true);
    expect(sameProductData(a, c)).toBe(false);
  });
});
