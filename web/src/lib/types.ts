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
  subcategories: string[];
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
