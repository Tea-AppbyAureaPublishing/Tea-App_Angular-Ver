import { Component, HostListener, effect, inject, signal } from '@angular/core';
import { CatalogApi } from '../services/catalog-api';
import { StoreModalService } from '../services/store-modal';
import { TeaStoreOption } from '../models/catalog.models';

@Component({
  selector: 'app-store-modal',
  standalone: true,
  templateUrl: './store-modal.html',
  styleUrl: './store-modal.css',
})
export class StoreModal {
  readonly modal = inject(StoreModalService);
  private readonly api = inject(CatalogApi);

  readonly title = signal('Opciones de compra');
  readonly stores = signal<TeaStoreOption[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  private requestKey = '';

  constructor() {
    effect(() => {
      const request = this.modal.request();
      if (!request) {
        this.stores.set([]);
        this.error.set(null);
        this.loading.set(false);
        this.requestKey = '';
        return;
      }

      const key = `${request.type}-${request.id}`;
      if (key === this.requestKey) return;
      this.requestKey = key;
      this.loading.set(true);
      this.error.set(null);
      this.stores.set([]);

      const request$ = request.type === 'tea'
        ? this.api.getTeaById(request.id)
        : this.api.getInfusionById(request.id);

      request$.subscribe({
        next: (product) => {
          if (this.requestKey !== key) return;
          this.title.set(product.name);
          this.stores.set(product.stores ?? []);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          if (this.requestKey !== key) return;
          console.error('Error al cargar las tiendas:', err);
          this.error.set('No se han podido cargar las tiendas. Comprueba la conexión e inténtalo de nuevo.');
          this.loading.set(false);
        },
      });
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.modal.request()) this.modal.close();
  }

  close(): void {
    this.modal.close();
  }

  formatPrice(option: TeaStoreOption): string | null {
    if (option.price === null || option.price.trim() === '') return null;
    const amount = Number(option.price);
    if (!Number.isFinite(amount)) return `${option.price} ${option.currency ?? ''}`.trim();
    try {
      return new Intl.NumberFormat('es-ES', {
        style: 'currency', currency: option.currency || 'EUR',
      }).format(amount);
    } catch {
      return `${option.price} ${option.currency ?? ''}`.trim();
    }
  }
}
