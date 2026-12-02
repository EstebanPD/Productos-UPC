export type Role = 'admin' | 'manager';

export interface SessionUser {
  username: string;
  role: Role;
}

export interface Product {
  id: number;
  upcCode: string;
  upcDescription: string | null;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: string;
  updatedDate: string;
  addedBy: string;
  modifiedBy: string;
  sourceId: number | null;
}

export interface Category {
  code: string;
  name: string | null;
  subcategories: string[];
}

/** Nodo del árbol de administración de catálogos (GET /categories/tree). */
export interface CatalogNode {
  code: string;
  name: string | null;
  productCount: number;
}

export interface CategoryNode extends CatalogNode {
  subcategories: CatalogNode[];
}

export interface FieldErrors {
  [field: string]: string | undefined;
}

export interface ApiErrorBody {
  statusCode: number;
  message?: string;
  errorId?: string;
  errors?: { field: string; messages: string[] }[];
}

/** Usuario manager administrado desde /users (GET /users). Nunca incluye el hash. */
export interface ManagedUser {
  id: number;
  username: string;
  role: Role;
  createdAt: string;
  passwordChangedAt: string | null;
}
