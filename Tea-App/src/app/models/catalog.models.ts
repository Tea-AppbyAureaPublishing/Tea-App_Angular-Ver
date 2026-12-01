export interface CatalogBenefit {
  code: string;
  label: string;
}

export interface CatalogTastingNote {
  code: string;
  label: string;
}

export interface TeaType {
  id: number;
  name: string;
}

export interface TeaPreparationSummary {
  id: number;
  name: string;
  method: string | null;
  temperature: string | null;
  time: string | null;
  quantity: string | null;
  waterVolumeMl: number | null;
  isPrimary: boolean;
}

export interface CatalogPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CatalogListResponse<T> {
  data: T[];
  pagination: CatalogPagination;
}

export interface TeaCatalogItem {
  id: number;
  name: string;
  description: string | null;
  type: TeaType;
  benefits: CatalogBenefit[];
  tastingNotes: CatalogTastingNote[];
  preparations: TeaPreparationSummary[];
}
