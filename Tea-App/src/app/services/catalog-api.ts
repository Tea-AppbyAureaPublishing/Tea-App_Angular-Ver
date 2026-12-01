import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import {  CatalogListResponse,  TeaCatalogItem,  InfusionListadoResponse,  InfusionDetalleApi} from '../models/catalog.models';

const API_URL = 'http://localhost:3000/api';

@Injectable({
  providedIn: 'root',
})
export class CatalogApi {
  private readonly http = inject(HttpClient);

  getTeas(page: number = 1, limit: number = 9): Observable<CatalogListResponse<TeaCatalogItem>> {
    const params = new HttpParams().set('page', page.toString()).set('limit', limit.toString());

    return this.http.get<CatalogListResponse<TeaCatalogItem>>(`${API_URL}/teas`, { params });
  }

  // INFUSIONES: obtener el listado
  getInfusions(page: number, limit: number) {
  return this.http.get<InfusionListadoResponse>(`${API_URL}/infusions?page=${page}&limit=${limit}`);
}

  // INFUSIONES: obtener el detalle por ID
  getInfusionById(id: number): Observable<InfusionDetalleApi> {
    return this.http.get<InfusionDetalleApi>(`${API_URL}/teas/${id}`);
  }

}
