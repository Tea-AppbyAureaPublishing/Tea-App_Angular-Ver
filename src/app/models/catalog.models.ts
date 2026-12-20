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

/** Opción de compra devuelta dentro del detalle de un té. */
export interface TeaStoreOption {
  id: number;
  name: string;
  websiteUrl: string;
  productName: string | null;
  productUrl: string;
  price: string | null;
  currency: string | null;
  quantity: string | null;
  availability: string | null;
  shippingInfo: string | null;
  validationNote: string | null;
  checkedAt: string | null;
}

/** Datos del modal de tiendas para tés e infusiones. */
export interface TeaStoreDetail {
  id: number;
  name: string;
  stores: TeaStoreOption[];
}

export interface InfusionStoreDetail {
  id: number;
  name: string;
  stores: TeaStoreOption[];
}

/**
 *  INFUSIONES
 */

// --- Modelo que usa la pantalla ---
export interface Preparacion {
  temperatura: string;
  tiempo: string;
  cantidad: string;
}

export interface Infusion {
  id: number;
  nombre: string;
  descripcion: string | null;
  tipo: string;
  beneficios: string;
  notaDeCata: string;
  preparacion: Preparacion;
}

export interface InfusionListadoApi {
  id: number;
  name: string;
  botanicalName: string | null;
  plantPart: string | null;
  plantParts: string[];
  category: string | null;
  benefits: CatalogBenefit[];
  tastingNotes: CatalogTastingNote[];
}

export interface InfusionPreparacionApi extends TeaPreparationSummary {
  instructions: string | null;
}

export interface InfusionDetalleApi extends InfusionListadoApi {
  description: string;
  safetyNotes: string | null;
  preparations: InfusionPreparacionApi[];
}

export type InfusionListadoResponse = CatalogListResponse<InfusionListadoApi>;

/**
 * Preparación devuelta por GET /api/infusions.
 * No incluye waterVolumeMl porque el backend no lo devuelve.
 */
export interface InfusionPreparationApi {
  id: number;
  name: string;
  method: string | null;
  temperature: string | null;
  time: string | null;
  quantity: string | null;
  instructions: string | null;
  isPrimary: boolean;
}

/**
 * Elemento del catálogo público de infusiones.
 */
export interface InfusionCatalogItem {
  id: number;
  name: string;
  description: string | null;
  botanicalName: string | null;
  plantParts: string[];
  safetyNotes: string | null;
  benefits: CatalogBenefit[];
  tastingNotes: CatalogTastingNote[];
  preparations: InfusionPreparationApi[];
}

export interface InfusionStoreDetail extends InfusionCatalogItem {
  stores: TeaStoreOption[];
}
