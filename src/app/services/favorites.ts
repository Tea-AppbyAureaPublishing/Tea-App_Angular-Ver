import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { toObservable } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import { Auth } from './auth';
import { environment } from '../../environments/environment';

export type FavoriteType = 'tea' | 'infusion';

export interface FavoriteItem {
  id: number;
  type: FavoriteType;
  name: string;
  description: string | null;
  createdAt: string;
  teaType?: { id: number; name: string };
  botanicalName?: string | null;
  plantParts?: string[];
  safetyNotes?: string | null;
}

interface FavoritesResponse {
  data: FavoriteItem[];
}

interface AddFavoriteResponse {
  message: string;
  data: FavoriteItem;
}

interface RemoveFavoriteResponse {
  message: string;
  data: { deleted: boolean };
}

const API_URL = environment.apiUrl;

@Injectable({ providedIn: 'root' })
export class FavoritesService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(Auth);

  // Los Signals notifican a las plantillas OnPush cuando cambia el estado.
  private readonly favoritesState = signal<FavoriteItem[]>([]);
  readonly favorites$ = toObservable(this.favoritesState);

  private readonly pendingKeys = signal<ReadonlySet<string>>(new Set<string>());
  private loading = false;

  constructor() {
    this.auth.authenticated$.subscribe((authenticated) => {
      if (authenticated) {
        this.loadFavorites();
      } else {
        this.favoritesState.set([]);
        this.pendingKeys.set(new Set<string>());
        this.loading = false;
      }
    });
  }

  get canManageFavorites(): boolean {
    return this.auth.isLoggedIn();
  }

  isFavorite(type: FavoriteType, itemId: number): boolean {
    return this.favoritesState().some(
      (favorite) => favorite.type === type && favorite.id === itemId,
    );
  }

  isPending(type: FavoriteType, itemId: number): boolean {
    return this.pendingKeys().has(this.key(type, itemId));
  }

  loadFavorites(): void {
    if (!this.auth.isLoggedIn() || this.loading) return;

    const token = this.auth.getToken();
    if (!token) return;

    this.loading = true;
    this.http
      .get<FavoritesResponse>(`${API_URL}/favorites`, {
        headers: this.authHeaders(token),
      })
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (response) => {
          if (this.auth.getToken() === token) {
            this.favoritesState.set(response.data ?? []);
          }
        },
        error: (error: unknown) => {
          this.handleRequestError('No se han podido cargar los favoritos:', error);
        },
      });
  }

  toggleFavorite(type: FavoriteType, itemId: number): void {
    if (!this.canManageFavorites || !Number.isInteger(itemId) || itemId <= 0) return;

    const key = this.key(type, itemId);
    if (this.pendingKeys().has(key)) return;

    this.pendingKeys.update((keys) => new Set([...keys, key]));
    const token = this.auth.getToken();
    if (!token) {
      this.removePendingKey(key);
      return;
    }

    if (this.isFavorite(type, itemId)) {
      this.http
        .delete<RemoveFavoriteResponse>(`${API_URL}/favorites/${type}/${itemId}`, {
          headers: this.authHeaders(token),
        })
        .pipe(finalize(() => this.removePendingKey(key)))
        .subscribe({
          next: () => {
            if (this.auth.getToken() === token) {
              this.favoritesState.update((favorites) =>
                favorites.filter(
                  (favorite) => !(favorite.type === type && favorite.id === itemId),
                ),
              );
            }
          },
          error: (error: unknown) => {
            this.handleRequestError('No se ha podido quitar el favorito:', error);
          },
        });
      return;
    }

    this.http
      .post<AddFavoriteResponse>(
        `${API_URL}/favorites`,
        { type, itemId },
        { headers: this.authHeaders(token) },
      )
      .pipe(finalize(() => this.removePendingKey(key)))
      .subscribe({
        next: (response) => {
          if (this.auth.getToken() === token) {
            this.favoritesState.update((favorites) => {
              const updated = favorites.filter(
                (favorite) =>
                  !(favorite.type === response.data.type && favorite.id === response.data.id),
              );
              return [...updated, response.data];
            });
          }
        },
        error: (error: unknown) => {
          this.handleRequestError('No se ha podido añadir el favorito:', error);
        },
      });
  }

  private removePendingKey(key: string): void {
    this.pendingKeys.update((keys) => {
      const updated = new Set(keys);
      updated.delete(key);
      return updated;
    });
  }

  private handleRequestError(message: string, error: unknown): void {
    console.error(message, error);

    if (error instanceof HttpErrorResponse && error.status === 401) {
      this.auth.logout();
    }
  }

  private authHeaders(token: string): HttpHeaders {
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }

  private key(type: FavoriteType, itemId: number): string {
    return `${type}:${itemId}`;
  }
}
