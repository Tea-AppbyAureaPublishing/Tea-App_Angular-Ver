import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CatalogApi } from '../services/catalog-api';
import { CatalogPagination, TeaCatalogItem } from '../models/catalog.models';

@Component({
  selector: 'app-tes',
  standalone: true,
  imports: [],
  templateUrl: './tes.html',
  styleUrl: './tes.css',
})
export class Tes implements OnInit {
  private readonly catalogApi = inject(CatalogApi);
  private readonly cdr = inject(ChangeDetectorRef);

  teas: TeaCatalogItem[] = [];
  pagination: CatalogPagination | null = null;

  loading = false;
  errorMessage: string | null = null;

  readonly pageSize = 9;

  favoriteTeaIds: number[] = [];

  ngOnInit(): void {
    this.loadTeas(1);
  }

  isFavorite(teaId: number): boolean {
    return this.favoriteTeaIds.includes(teaId);
  }

  toggleFavorite(teaId: number): void {
    if (this.isFavorite(teaId)) {
      this.favoriteTeaIds = this.favoriteTeaIds.filter((id) => id !== teaId);
    } else {
      this.favoriteTeaIds = [...this.favoriteTeaIds, teaId];
    }
  }

  loadTeas(page: number): void {
    this.loading = true;
    this.errorMessage = null;

    this.cdr.markForCheck();

    this.catalogApi.getTeas(page, this.pageSize).subscribe({
      next: (response) => {
        this.teas = response.data;
        this.pagination = response.pagination;
        this.loading = false;

        this.cdr.markForCheck();
      },
      error: (error: unknown) => {
        console.error('Error al cargar el catálogo de tés:', error);

        this.errorMessage =
          'No se ha podido cargar el catálogo. Comprueba que el servidor esté funcionando e inténtalo de nuevo.';

        this.loading = false;

        this.cdr.markForCheck();
      },
    });
  }

  goToPreviousPage(): void {
    if (this.pagination && this.pagination.page > 1 && !this.loading) {
      this.loadTeas(this.pagination.page - 1);
    }
  }

  goToNextPage(): void {
    if (this.pagination && this.pagination.page < this.pagination.totalPages && !this.loading) {
      this.loadTeas(this.pagination.page + 1);
    }
  }

  retry(): void {
    this.loadTeas(this.pagination?.page ?? 1);
  }
}
