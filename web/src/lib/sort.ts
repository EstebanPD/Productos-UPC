import type { Product } from './types';

/** Preferencia de orden del listado. Se guarda en una cookie para que persista entre visitas. */
export const SORT_COOKIE = 'upc_orden';

export const SORT_OPTIONS = [
  { value: 'id', label: 'Orden del catálogo (Id)' },
  { value: 'modificacion-desc', label: 'Modificación: más reciente primero' },
  { value: 'modificacion-asc', label: 'Modificación: más antigua primero' },
  { value: 'alta-desc', label: 'Alta: más reciente primero' },
  { value: 'alta-asc', label: 'Alta: más antigua primero' },
] as const;

export type SortKey = (typeof SORT_OPTIONS)[number]['value'];

export const DEFAULT_SORT: SortKey = 'id';

export function isSortKey(value: unknown): value is SortKey {
  return SORT_OPTIONS.some((o) => o.value === value);
}

const FIELD = { alta: 'dateAdded', modificacion: 'updatedDate' } as const;

/** Ordena sin mutar el arreglo. Ante fechas iguales desempata por Id para que el orden sea estable. */
export function sortProducts(products: Product[], key: SortKey): Product[] {
  if (key === 'id') return [...products].sort((a, b) => a.id - b.id);
  const [field, dir] = key.split('-') as [keyof typeof FIELD, 'asc' | 'desc'];
  const sign = dir === 'asc' ? 1 : -1;
  const prop = FIELD[field];
  return [...products].sort((a, b) => {
    const diff = Date.parse(a[prop]) - Date.parse(b[prop]);
    return diff !== 0 ? diff * sign : a.id - b.id;
  });
}

/** Columna y sentido para aria-sort y para alternar desde el encabezado de la tabla. */
export function sortStateFor(key: SortKey, field: keyof typeof FIELD): 'ascending' | 'descending' | 'none' {
  if (!key.startsWith(`${field}-`)) return 'none';
  return key.endsWith('-asc') ? 'ascending' : 'descending';
}

export function toggleSort(key: SortKey, field: keyof typeof FIELD): SortKey {
  // Primer clic: más reciente primero; segundo clic: más antigua primero.
  return key === `${field}-desc` ? (`${field}-asc` as SortKey) : (`${field}-desc` as SortKey);
}
