import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import {
  CatalogListResponse,
  InfusionCatalogItem,
  TeaCatalogItem,
  TeaStoreDetail,
  InfusionStoreDetail,
} from '../models/catalog.models';

import { environment } from '../../environments/environment';

export type { InfusionCatalogItem } from '../models/catalog.models';

const API_URL = environment.apiUrl;

export interface TeaCatalogFilters {
  search?: string;
  types?: string[];
  benefits?: string[];
  notes?: string[];
  sort?: 'asc' | 'desc';
}

export interface InfusionCatalogFilters {
  search?: string;
  sort?: 'asc' | 'desc';
  benefits?: string[];
  notes?: string[];
}

@Injectable({
  providedIn: 'root',
})
export class CatalogApi {
  private readonly http = inject(HttpClient);

  getInfusions(
    page: number = 1,
    limit: number = 9,
    filters: InfusionCatalogFilters = {},
  ): Observable<CatalogListResponse<InfusionCatalogItem>> {
    let params = new HttpParams().set('page', page.toString()).set('limit', limit.toString());

    if (filters.benefits?.length) {
      params = params.set('benefits', filters.benefits.join(','));
    }

    if (filters.notes?.length) {
      params = params.set('notes', filters.notes.join(','));
    }

    const search = filters.search?.trim();

    if (search) {
      params = params.set('search', search);
    }

    if (filters.sort) {
      params = params.set('sort', filters.sort);
    }

    return this.http.get<CatalogListResponse<InfusionCatalogItem>>(`${API_URL}/infusions`, {
      params,
    });
  }

  getInfusionById(id: number): Observable<InfusionStoreDetail> {
    return this.http.get<InfusionStoreDetail>(`${API_URL}/infusions/${id}`);
  }

  getTeas(
    page: number = 1,
    limit: number = 9,
    filters: TeaCatalogFilters = {},
  ): Observable<CatalogListResponse<TeaCatalogItem>> {
    let params = new HttpParams().set('page', page.toString()).set('limit', limit.toString());

    const search = filters.search?.trim();

    if (search) {
      params = params.set('search', search);
    }

    if (filters.types?.length) {
      params = params.set('types', filters.types.join(','));
    }

    if (filters.benefits?.length) {
      params = params.set('benefits', filters.benefits.join(','));
    }

    if (filters.notes?.length) {
      params = params.set('notes', filters.notes.join(','));
    }

    if (filters.sort) {
      params = params.set('sort', filters.sort);
    }

    return this.http.get<CatalogListResponse<TeaCatalogItem>>(`${API_URL}/teas`, { params });
  }

  /** Obtiene el detalle de un té, incluidas sus opciones de compra. */
  getTeaById(id: number): Observable<TeaStoreDetail> {
    return this.http.get<TeaStoreDetail>(`${API_URL}/teas/${id}`);
  }
}
