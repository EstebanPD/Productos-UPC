/**
 * Validación y normalización de una fila del CSV de productos.
 * Funciones puras (sin BD) para poder probarlas de forma unitaria.
 */

export const CSV_HEADER = [
  'Id',
  'UpcDescription',
  'UpcCode',
  'CategoryCode',
  'SubCategoryCode',
  'DateAdded',
  'UpdatedDate',
  'AddedBy',
  'ModifiedBy',
] as const;

export interface NormalizedProductRow {
  sourceId: number;
  upcDescription: string | null;
  upcCode: string;
  categoryCode: string;
  subcategoryCode: string;
  dateAdded: Date;
  updatedDate: Date;
  addedBy: string;
  modifiedBy: string;
}

export interface RowValidationResult {
  data: NormalizedProductRow | null;
  errors: string[];
  warnings: string[];
}

export const UPC_REGEX = /^\d{12}$/;
export const ISO_UTC_REGEX =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;
const CODE_REGEX = /^[A-Z0-9]+$/;
const SUBCODE_REGEX = /^[A-Z0-9]+-[A-Z0-9]+$/;

export function describeUpcProblem(value: string): string {
  if (value === '') return 'UpcCode vacío';
  if (/e\+?\d+/i.test(value) && /^[\d.,]+e\+?\d+$/i.test(value))
    return `UpcCode "${value}" está en notación científica (dato dañado por una hoja de cálculo; no se puede recuperar)`;
  if (/^\d+$/.test(value) && value.length === 11)
    return `UpcCode "${value}" tiene 11 dígitos (posible cero inicial perdido); no se completa automáticamente`;
  if (/^\d+$/.test(value))
    return `UpcCode "${value}" tiene ${value.length} dígitos; se esperan 12`;
  return `UpcCode "${value}" contiene caracteres no numéricos`;
}

export function parseIsoUtc(value: string): Date | null {
  if (!ISO_UTC_REGEX.test(value)) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Si la descripción trae una coma sin comillas, la fila llega con 10 columnas.
 * Se repara solo si es inequívoco: al unir las columnas 2 y 3, el UpcCode
 * queda en su lugar con 12 dígitos.
 */
export function repairExtraColumn(fields: string[]): string[] | null {
  if (fields.length !== CSV_HEADER.length + 1) return null;
  const candidate = [
    fields[0],
    `${fields[1]},${fields[2]}`,
    ...fields.slice(3),
  ];
  return UPC_REGEX.test(candidate[2].trim()) ? candidate : null;
}

export function validateCsvRow(rawFields: string[]): RowValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  let fields = rawFields;

  if (fields.length !== CSV_HEADER.length) {
    const repaired = repairExtraColumn(fields);
    if (!repaired) {
      return {
        data: null,
        errors: [
          `La fila tiene ${fields.length} columnas; se esperan ${CSV_HEADER.length}`,
        ],
        warnings,
      };
    }
    fields = repaired;
    warnings.push(
      'La descripción traía una coma sin comillas; se unieron las columnas 2 y 3',
    );
  }

  const trimmed = fields.map((f) => f.trim());
  trimmed.forEach((value, i) => {
    if (value !== fields[i])
      warnings.push(
        `${CSV_HEADER[i]} tenía espacios al inicio o al final; se recortaron`,
      );
  });
  const [
    idRaw,
    desc,
    upcRaw,
    catRaw,
    subRaw,
    addedRaw,
    updatedRaw,
    addedBy,
    modifiedBy,
  ] = trimmed;

  const sourceId = /^\d+$/.test(idRaw) ? Number(idRaw) : NaN;
  if (Number.isNaN(sourceId)) errors.push(`Id "${idRaw}" no es un entero`);

  if (!UPC_REGEX.test(upcRaw)) errors.push(describeUpcProblem(upcRaw));

  const categoryCode = catRaw.toUpperCase();
  const subcategoryCode = subRaw.toUpperCase();
  if (!catRaw) errors.push('CategoryCode es obligatorio');
  else if (!CODE_REGEX.test(categoryCode))
    errors.push(`CategoryCode "${catRaw}" tiene un formato inválido`);
  if (!subRaw) errors.push('SubCategoryCode es obligatorio');
  else if (!SUBCODE_REGEX.test(subcategoryCode))
    errors.push(`SubCategoryCode "${subRaw}" tiene un formato inválido`);
  if (catRaw && catRaw !== categoryCode)
    warnings.push(`CategoryCode "${catRaw}" se normalizó a mayúsculas`);
  if (subRaw && subRaw !== subcategoryCode)
    warnings.push(`SubCategoryCode "${subRaw}" se normalizó a mayúsculas`);
  if (catRaw && subRaw && !subcategoryCode.startsWith(`${categoryCode}-`)) {
    errors.push(
      `La SubCategoría ${subcategoryCode} no pertenece a la Categoría ${categoryCode}`,
    );
  }

  const dateAdded = parseIsoUtc(addedRaw);
  const updatedDate = parseIsoUtc(updatedRaw);
  if (!dateAdded)
    errors.push(
      `DateAdded "${addedRaw}" no está en formato UTC ISO 8601 (YYYY-MM-DDTHH:mm:ssZ)`,
    );
  if (!updatedDate)
    errors.push(
      `UpdatedDate "${updatedRaw}" no está en formato UTC ISO 8601 (YYYY-MM-DDTHH:mm:ssZ)`,
    );
  if (dateAdded && updatedDate && updatedDate < dateAdded) {
    warnings.push(
      'UpdatedDate es anterior a DateAdded; se carga tal como viene',
    );
  }

  if (!addedBy) errors.push('AddedBy es obligatorio');
  if (!modifiedBy) errors.push('ModifiedBy es obligatorio');
  if (!desc) warnings.push('UpcDescription vacío');

  if (errors.length > 0) return { data: null, errors, warnings };
  return {
    data: {
      sourceId,
      upcDescription: desc || null,
      upcCode: upcRaw,
      categoryCode,
      subcategoryCode,
      dateAdded: dateAdded!,
      updatedDate: updatedDate!,
      addedBy,
      modifiedBy,
    },
    errors,
    warnings,
  };
}

/** Dos filas con el mismo UPC son duplicado exacto si todos sus datos (menos el Id) coinciden. */
export function sameProductData(
  a: NormalizedProductRow,
  b: NormalizedProductRow,
): boolean {
  return (
    a.upcCode === b.upcCode &&
    a.upcDescription === b.upcDescription &&
    a.subcategoryCode === b.subcategoryCode &&
    a.dateAdded.getTime() === b.dateAdded.getTime() &&
    a.updatedDate.getTime() === b.updatedDate.getTime() &&
    a.addedBy === b.addedBy &&
    a.modifiedBy === b.modifiedBy
  );
}
