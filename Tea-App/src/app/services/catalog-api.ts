import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { CatalogListResponse, TeaCatalogItem } from '../models/catalog.models';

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
}
