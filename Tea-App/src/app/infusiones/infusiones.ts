
import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CatalogApi } from '../services/catalog-api';
import {
  CatalogPagination,
  Infusion,
  InfusionDetalleApi,
  InfusionListadoApi,
} from '../models/catalog.models';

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

  readonly pageSize = 9;

  favoriteInfusionsIds: number[] = [];

  ngOnInit(): void {
    this.cargarInfusiones(1);
  }

  // Comprueba si una infusión está en favoritos
  isFavorite(infusionId: number): boolean {
    return this.favoriteInfusionsIds.includes(infusionId);
  }

  // Añade o elimina una infusión de favoritos
  toggleFavorite(infusionId: number): void {
    if (this.isFavorite(infusionId)) {
      this.favoriteInfusionsIds = this.favoriteInfusionsIds.filter(
        id => id !== infusionId
      );
    } else {
      this.favoriteInfusionsIds.push(infusionId);
    }
  }

  // Carga el listado de infusiones
  cargarInfusiones(page: number): void {
    this.cargando = true;
    this.errorMessage = null;

    this.catalogApi.getInfusions(page, this.pageSize).subscribe({
      next: response => {
        this.pagination = response.pagination;

        // Mostramos primero los datos que devuelve el listado
        this.infusiones = response.data.map(item => this.aInfusion(item));

        this.cargando = false;
        this.cdr.markForCheck();

        // Después completamos los datos de cada infusión
        response.data.forEach(item => this.cargarDetalle(item));
      },

      error: () => {
        this.errorMessage = 'No se pudieron cargar las infusiones.';
        this.cargando = false;
        this.cdr.markForCheck();
      }
    });
  }

  // Convierte los datos del listado al modelo Infusion
  private aInfusion(item: InfusionListadoApi): Infusion {
    return {
      id: item.id,
      nombre: item.name,
      descripcion: null,
      tipo: item.category ?? item.plantParts?.join(', ') ?? item.plantPart ?? '',
      beneficios: item.benefits.map(benefit => benefit.label).join(', '),
      notaDeCata: item.tastingNotes.map(note => note.label).join(', '),
      preparacion: {
        temperatura: '—',
        tiempo: '—',
        cantidad: '—'
      }
    };
  }

  // Completa una infusión con los datos de su detalle
  private cargarDetalle(item: InfusionListadoApi): void {
    this.catalogApi.getInfusionById(item.id).subscribe({
      next: detalle => {
        const infusion = this.infusiones.find(
          infusion => infusion.id === item.id
        );

        if (infusion) {
          this.actualizarInfusion(infusion, detalle);
          this.cdr.markForCheck();
        }
      },
      error: () => {
        // Si falla el detalle, mantenemos los datos del listado
      }
    });
  }

  // Actualiza la descripción y preparación
  private actualizarInfusion(
    infusion: Infusion,
    detalle: InfusionDetalleApi
  ): void {
    const preparacion =
      detalle.preparations.find(item => item.isPrimary) ??
      detalle.preparations[0];

    infusion.descripcion = detalle.description ?? null;

    if (preparacion) {
      infusion.preparacion = {
        temperatura: preparacion.temperature ?? '—',
        tiempo: preparacion.time ?? '—',
        cantidad: preparacion.quantity ?? '—'
      };
    }
  }

  // Cambia a la página anterior
  goToPreviousPage(): void {
    if (this.pagination && this.pagination.page > 1 && !this.cargando) {
      this.cargarInfusiones(this.pagination.page - 1);
    }
  }

  // Cambia a la página siguiente
  goToNextPage(): void {
    if (
      this.pagination &&
      this.pagination.page < this.pagination.totalPages &&
      !this.cargando
    ) {
      this.cargarInfusiones(this.pagination.page + 1);
    }
  }

  // Vuelve a intentar cargar las infusiones
  retry(): void {
    this.cargarInfusiones(this.pagination?.page ?? 1);
  }
}
