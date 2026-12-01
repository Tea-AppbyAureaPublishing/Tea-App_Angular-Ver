import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { CatalogListResponse, TeaCatalogItem } from '../models/catalog.models';

export interface InfusionCatalogItem {
  id: number;
  name: string;
  description: string | null;
  type?: { id: number; name: string } | null;
  benefits: { code: string; label: string }[];
  tastingNotes: { code: string; label: string }[];
  preparations?: TeaCatalogItem['preparations'];
}

const API_URL = 'http://localhost:3000/api';

export interface TeaCatalogFilters {
  search?: string;
  types?: string[];
  benefits?: string[];
  notes?: string[];
  sort?: 'asc' | 'desc';
}

@Injectable({
  providedIn: 'root',
})
export class CatalogApi {
  private readonly http = inject(HttpClient);

  getInfusions(
    page: number = 1,
    limit: number = 9,
    filters: Pick<TeaCatalogFilters, 'benefits' | 'notes' | 'sort'> = {},
  ): Observable<CatalogListResponse<InfusionCatalogItem>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    if (filters.benefits?.length) params = params.set('benefits', filters.benefits.join(','));
    if (filters.notes?.length) params = params.set('notes', filters.notes.join(','));
    if (filters.sort) params = params.set('sort', filters.sort);

    return this.http.get<CatalogListResponse<InfusionCatalogItem>>(`${API_URL}/infusions`, { params });
  }

  getTeas(
    page: number = 1,
    limit: number = 9,
    filters: TeaCatalogFilters = {},
  ): Observable<CatalogListResponse<TeaCatalogItem>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    const search = filters.search?.trim();
    if (search) params = params.set('search', search);
    if (filters.types?.length) params = params.set('types', filters.types.join(','));
    if (filters.benefits?.length) params = params.set('benefits', filters.benefits.join(','));
    if (filters.notes?.length) params = params.set('notes', filters.notes.join(','));
    if (filters.sort) params = params.set('sort', filters.sort);

    return this.http.get<CatalogListResponse<TeaCatalogItem>>(`${API_URL}/teas`, { params });
  }
}
