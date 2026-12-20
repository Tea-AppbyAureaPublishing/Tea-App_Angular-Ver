import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CatalogApi } from '../services/catalog-api';
import { TeaStoreDetail, TeaStoreOption } from '../models/catalog.models';

@Component({
  selector: 'app-tiendas',
  standalone: true,
  imports: [],
  templateUrl: './tiendas.html',
  styleUrl: './tiendas.css',
})
export class Tiendas implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly catalogApi = inject(CatalogApi);

  tea: TeaStoreDetail | null = null;
  loading = true;
  errorMessage: string | null = null;

  ngOnInit(): void {
    this.loadTea();
  }

  loadTea(): void {
    const rawId = this.route.snapshot.paramMap.get('teaId');
    const teaId = Number(rawId);

    if (!rawId || !Number.isInteger(teaId) || teaId <= 0) {
      this.loading = false;
      this.errorMessage = 'El identificador del té no es válido.';
      return;
    }

    this.loading = true;
    this.errorMessage = null;

    this.catalogApi.getTeaById(teaId).subscribe({
      next: (tea) => {
        this.tea = tea;
        this.loading = false;
      },
      error: (error: unknown) => {
        console.error('Error al cargar las tiendas del té:', error);
        this.tea = null;
        this.errorMessage =
          'No se han podido cargar las opciones de compra. Comprueba la conexión e inténtalo de nuevo.';
        this.loading = false;
      },
    });
  }

  formatPrice(option: TeaStoreOption): string | null {
    if (option.price === null || option.price.trim() === '') return null;

    const amount = Number(option.price);
    if (!Number.isFinite(amount)) return `${option.price} ${option.currency ?? ''}`.trim();

    try {
      return new Intl.NumberFormat('es-ES', {
        style: 'currency',
        currency: option.currency || 'EUR',
      }).format(amount);
    } catch {
      return `${option.price} ${option.currency ?? ''}`.trim();
    }
  }

  formatCheckedAt(value: string | null): string | null {
    if (!value) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return date.toLocaleDateString('es-ES');
  }

  goBack(): void {
    void this.router.navigate(['/tes']);
  }
}
