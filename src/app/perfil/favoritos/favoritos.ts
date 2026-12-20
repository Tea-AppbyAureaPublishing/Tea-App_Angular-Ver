import { Component, effect, inject, signal, untracked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FavoritesService } from '../../services/favorites';
import { CatalogApi } from '../../services/catalog-api';
import { StoreModalService } from '../../services/store-modal';
import { FavoriteItem, FavoriteType } from '../../models/favorites.models';

/** Datos del catálogo que se muestran en la tarjeta (el endpoint de favoritos no los incluye). */
interface FavoriteDetail {
  benefits: { code: string; label: string }[];
  tastingNotes: { code: string; label: string }[];
  preparations: {
    id: number;
    name: string | null;
    temperature: string | null;
    time: string | null;
    quantity: string | null;
    isPrimary: boolean;
  }[];
}

@Component({
  selector: 'app-favoritos',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './favoritos.html',
  styleUrl: './favoritos.css',
})
export class Favoritos {
  readonly favorites = inject(FavoritesService);
  private readonly catalogApi = inject(CatalogApi);
  private readonly storeModal = inject(StoreModalService);

  /** Detalle de cada favorito, indexado por "tipo:id". */
  readonly details = signal<Record<string, FavoriteDetail>>({});
  private readonly requested = new Set<string>();

  constructor() {
    // Cada vez que cambia la lista de favoritos, se piden los detalles que falten.
    effect(() => {
      const items = this.favorites.items();
      untracked(() => this.loadDetails(items));
    });
  }

  private keyOf(type: FavoriteType, itemId: number): string {
    return `${type}:${itemId}`;
  }

  detailOf(item: FavoriteItem): FavoriteDetail | undefined {
    return this.details()[this.keyOf(item.type, item.itemId)];
  }

  private loadDetails(items: FavoriteItem[]): void {
    for (const item of items) {
      const key = this.keyOf(item.type, item.itemId);

      if (this.requested.has(key)) {
        continue;
      }

      this.requested.add(key);

      const request = item.type === 'tea'
        ? this.catalogApi.getTeaById(item.itemId)
        : this.catalogApi.getInfusionById(item.itemId);

      request.subscribe({
        next: response => {
          const detail = response as unknown as Partial<FavoriteDetail>;

          this.details.update(current => ({
            ...current,
            [key]: {
              benefits: detail.benefits ?? [],
              tastingNotes: detail.tastingNotes ?? [],
              preparations: detail.preparations ?? [],
            },
          }));
        },
        // Si falla, la tarjeta se muestra sin esos datos y se reintentará más adelante.
        error: () => this.requested.delete(key),
      });
    }
  }

  removeFavorite(type: FavoriteType, itemId: number): void {
    this.favorites.toggleFavorite(type, itemId);
  }

  openStores(type: FavoriteType, itemId: number): void {
    this.storeModal.open(type, itemId);
  }

  retryLoad(): void {
    this.favorites.load();
  }
}