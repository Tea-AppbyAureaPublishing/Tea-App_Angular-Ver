import { Component, OnInit, inject, ChangeDetectorRef, HostListener } from '@angular/core';

import { CatalogApi } from '../services/catalog-api';
import { InfusionCatalogItem } from '../models/catalog.models';
import { CatalogPagination, Infusion } from '../models/catalog.models';

@Component({
  selector: 'app-infusiones',
  standalone: true,
  imports: [],
  templateUrl: './infusiones.html',
  styleUrl: './infusiones.css',
})
export class Infusiones implements OnInit {
  private readonly catalogApi = inject(CatalogApi);
  private readonly cdr = inject(ChangeDetectorRef);

  infusiones: Infusion[] = [];
  pagination: CatalogPagination | null = null;

  cargando = false;
  errorMessage: string | null = null;
  errorCargaMas: string | null = null;

  readonly pageSize = 9;

  favoriteInfusionsIds: number[] = [];

  ngOnInit(): void {
    this.cargarInfusiones(1);
  }

  @HostListener('window:scroll')
  onWindowScroll(): void {
    if (!this.pagination || this.cargando || this.pagination.page >= this.pagination.totalPages) {
      return;
    }

    const nearBottom =
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 500;

    if (nearBottom) {
      this.cargarInfusiones(this.pagination.page + 1, true);
    }
  }

  isFavorite(infusionId: number): boolean {
    return this.favoriteInfusionsIds.includes(infusionId);
  }

  toggleFavorite(infusionId: number): void {
    this.favoriteInfusionsIds = this.isFavorite(infusionId)
      ? this.favoriteInfusionsIds.filter((id) => id !== infusionId)
      : [...this.favoriteInfusionsIds, infusionId];
  }

  private aInfusion(item: InfusionCatalogItem): Infusion {
    const preparation = item.preparations.find((item) => item.isPrimary) ?? item.preparations[0];

    return {
      id: item.id,
      nombre: item.name,
      descripcion: item.description,
      tipo: item.plantParts.join(', '),
      beneficios: item.benefits.map((benefit) => benefit.label).join(', '),
      notaDeCata: item.tastingNotes.map((note) => note.label).join(', '),
      preparacion: {
        temperatura: preparation?.temperature ?? '—',
        tiempo: preparation?.time ?? '—',
        cantidad: preparation?.quantity ?? '—',
      },
    };
  }

  cargarInfusiones(page: number, append = false): void {
    if (this.cargando) {
      return;
    }

    this.cargando = true;
    this.errorMessage = null;
    this.errorCargaMas = null;
    this.cdr.markForCheck();

    this.catalogApi.getInfusions(page, this.pageSize).subscribe({
      next: (response) => {
        const nuevasInfusiones = response.data.map((item) => this.aInfusion(item));

        this.infusiones = append ? [...this.infusiones, ...nuevasInfusiones] : nuevasInfusiones;

        this.pagination = response.pagination;
        this.cargando = false;
        this.cdr.markForCheck();

        // Si la primera página no permite desplazarse,
        // seguimos cargando hasta que haya contenido suficiente.
        if (
          this.pagination.page < this.pagination.totalPages &&
          document.documentElement.scrollHeight <= window.innerHeight + 80
        ) {
          queueMicrotask(() => {
            if (!this.cargando && this.pagination) {
              this.cargarInfusiones(this.pagination.page + 1, true);
            }
          });
        }
      },

      error: (error: unknown) => {
        console.error('Error al cargar el catálogo de infusiones:', error);

        const message =
          'No se ha podido cargar el catálogo. Comprueba que el servidor esté funcionando e inténtalo de nuevo.';

        if (append) {
          this.errorCargaMas = message;
        } else {
          this.errorMessage = message;
        }

        this.cargando = false;
        this.cdr.markForCheck();
      },
    });
  }

  retry(): void {
    if (this.errorCargaMas && this.pagination) {
      this.cargarInfusiones(this.pagination.page + 1, true);
      return;
    }

    this.cargarInfusiones(1);
  }
}
