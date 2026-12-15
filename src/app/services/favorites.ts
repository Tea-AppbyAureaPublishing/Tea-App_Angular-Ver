
import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, Subscription, map } from 'rxjs';

import { Auth } from './auth';
import { API_URL } from './api-config';
import { FavoriteItem, FavoriteTarget, FavoriteType } from '../models/favorites.models';

interface ApiFavorite {
  id: number;
  type: FavoriteType;
  name: string;
  description: string | null;
  teaType?: { id: number; name: string } | null;
  botanicalName?: string | null;
  createdAt: string;
}

interface ApiFavoriteResponse {
  message: string;
  data: ApiFavorite;
}

interface ApiFavoriteListResponse {
  data: ApiFavorite[];
}

@Injectable({ providedIn: 'root' })
export class FavoritesService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(Auth);

  private readonly state = signal<FavoriteItem[]>([]);
  private readonly pending = new Set<string>();
  private loadSub: Subscription | null = null;
  private noticeTimer: ReturnType<typeof setTimeout> | null = null;

  readonly items = computed(() =>
    [...this.state()].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    )
  );

  readonly loading = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly loginPromptVisible = signal(false);
  readonly actionError = signal<string | null>(null);

  readonly canManageFavorites = computed(() => this.auth.isLoggedIn());

  private readonly keys = computed(
    () => new Set(
      this.state().map(f => this.keyOf(f.type, f.itemId))
    )
  );

  constructor() {
    this.auth.authenticated$.subscribe(isAuthenticated => {
      if (isAuthenticated) {
        this.load();
      } else {
        this.clear();
      }
    });
  }

  private keyOf(type: FavoriteType, itemId: number): string {
    return `${type}:${itemId}`;
  }

  private getHeaders(): HttpHeaders {
    return new HttpHeaders({
      Authorization: `Bearer ${this.auth.getToken()}`
    });
  }

  private mapFavorite(favorite: ApiFavorite): FavoriteItem {
    return {
      type: favorite.type,
      itemId: favorite.id,
      name: favorite.name,
      description: favorite.description,
      subtitle: favorite.type === 'tea'
        ? favorite.teaType?.name ?? null
        : favorite.botanicalName ?? null,
      createdAt: favorite.createdAt
    };
  }

  isFavorite(type: FavoriteType, itemId: number): boolean {
    return this.keys().has(this.keyOf(type, itemId));
  }

  isPending(type: FavoriteType, itemId: number): boolean {
    return this.pending.has(this.keyOf(type, itemId));
  }

  toggleFavorite(type: FavoriteType, itemId: number, name = '', description: string | null = null, subtitle: string | null = null): void {
    this.toggle({
      type,
      itemId,
      name,
      description,
      subtitle
    });
  }

  toggle(target: FavoriteTarget): void {
    if (!this.auth.isLoggedIn()) {
      this.loginPromptVisible.set(true);
      return;
    }

    const key = this.keyOf(target.type, target.itemId);

    if (this.pending.has(key)) return;

    if (this.isFavorite(target.type, target.itemId)) {
      this.remove(target.type, target.itemId);
    } else {
      this.add(target);
    }
  }

  dismissLoginPrompt(): void {
    this.loginPromptVisible.set(false);
  }

  load(): void {
    this.loadSub?.unsubscribe();
    this.loading.set(true);
    this.loadError.set(null);

    this.loadSub = this.fetchAll().subscribe({
      next: items => {
        this.state.set(items);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set('No se han podido cargar tus favoritos. Inténtalo de nuevo.');
        this.loading.set(false);
      }
    });
  }

  private clear(): void {
    this.loadSub?.unsubscribe();
    this.state.set([]);
    this.loading.set(false);
    this.loadError.set(null);
    this.loginPromptVisible.set(false);
    this.pending.clear();
  }

  private add(target: FavoriteTarget): void {
    const key = this.keyOf(target.type, target.itemId);

    const item: FavoriteItem = {
      ...target,
      createdAt: new Date().toISOString()
    };

    this.pending.add(key);
    this.state.update(list => [...list, item]);

    this.requestAdd(target).subscribe({
      next: saved => {
        this.pending.delete(key);
        this.state.update(list =>
          list.map(f =>
            this.keyOf(f.type, f.itemId) === key
              ? { ...f, ...saved }
              : f
          )
        );
      },
      error: () => {
        this.pending.delete(key);
        this.state.update(list =>
          list.filter(f => this.keyOf(f.type, f.itemId) !== key)
        );
        this.showActionError('No se ha podido añadir a favoritos. Inténtalo de nuevo.');
      }
    });
  }

  private remove(type: FavoriteType, itemId: number): void {
    const key = this.keyOf(type, itemId);

    const removed = this.state().find(
      f => this.keyOf(f.type, f.itemId) === key
    );

    this.pending.add(key);
    this.state.update(list =>
      list.filter(f => this.keyOf(f.type, f.itemId) !== key)
    );

    this.requestRemove(type, itemId).subscribe({
      next: () => {
        this.pending.delete(key);
      },
      error: () => {
        this.pending.delete(key);

        if (removed) {
          this.state.update(list => [...list, removed]);
        }

        this.showActionError('No se ha podido quitar de favoritos. Inténtalo de nuevo.');
      }
    });
  }

  private showActionError(message: string): void {
    this.actionError.set(message);

    if (this.noticeTimer) {
      clearTimeout(this.noticeTimer);
    }

    this.noticeTimer = setTimeout(
      () => this.actionError.set(null),
      4000
    );
  }

  private fetchAll(): Observable<FavoriteItem[]> {
    return this.http.get<ApiFavoriteListResponse>(
      `${API_URL}/favorites`,
      { headers: this.getHeaders() }
    ).pipe(
      map(response => response.data.map(item => this.mapFavorite(item)))
    );
  }

  private requestAdd(target: FavoriteTarget): Observable<FavoriteItem> {
    return this.http.post<ApiFavoriteResponse>(
      `${API_URL}/favorites`,
      {
        type: target.type,
        itemId: target.itemId
      },
      { headers: this.getHeaders() }
    ).pipe(
      map(response => this.mapFavorite(response.data))
    );
  }

  private requestRemove(type: FavoriteType, itemId: number): Observable<unknown> {
    return this.http.delete(
      `${API_URL}/favorites/${type}/${itemId}`,
      { headers: this.getHeaders() }
    );
  }
}
