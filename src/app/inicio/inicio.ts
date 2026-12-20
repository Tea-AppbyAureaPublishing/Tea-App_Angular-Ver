import { Component, ChangeDetectorRef, inject } from '@angular/core';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { CatalogApi } from '../services/catalog-api';
import { FavoritesService } from '../services/favorites';
import { StoreModalService } from '../services/store-modal';
import {
  InfusionCatalogItem,
  TeaCatalogItem,
  TeaPreparationSummary,
  InfusionPreparationApi,
} from '../models/catalog.models';

type TeaRecommendation = TeaCatalogItem & {
  recommendationKind: 'Té';
};

type InfusionRecommendation = InfusionCatalogItem & {
  recommendationKind: 'Infusión';
};

type RecommendationItem = TeaRecommendation | InfusionRecommendation;

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [],
  templateUrl: './inicio.html',
  styleUrl: './inicio.css',
})
export class Inicio {
  private readonly catalogApi = inject(CatalogApi);
  readonly favorites = inject(FavoritesService);
  private readonly storeModal = inject(StoreModalService);
  private readonly cdr = inject(ChangeDetectorRef);

  private selectedBenefits = new Set<string>();
  private selectedTastings = new Set<string>();

  recommendations: RecommendationItem[] = [];
  hasSearched = false;
  loadingRecommendations = false;
  recommendationError: string | null = null;

  private readonly benefitCodes: Record<string, string> = {
    'Estado de ánimo': 'animo',
    'Fatiga Mental': 'mental',
    'Sistema Digestivo': 'digestivo',
    Detox: 'detox',
    Antioxidante: 'antioxidante',
    'Control de Peso': 'peso',
    Circulación: 'circulacion',
    Energía: 'energia',
    'Congestión y Resfriado': 'gripe',
    'Inflamación Articular': 'articular',
    'Sistema Inmune': 'inmune',
  };

  private readonly tastingCodes: Record<string, string> = {
    'Herbal y Floral': 'hyf',
    Dulce: 'dulce',
    Afrutado: 'afrutado',
    'Frutos Secos': 'secos',
    Fresco: 'fresco',
    'Umami y Marino': 'umami',
    Lácteo: 'lacteo',
    Terroso: 'terroso',
    Robusto: 'robusto',
    Madera: 'madera',
  };

  isBenefitSelected(benefit: string): boolean {
    return this.selectedBenefits.has(benefit);
  }

  isTastingSelected(tasting: string): boolean {
    return this.selectedTastings.has(tasting);
  }

  toggleBenefit(benefit: string): void {
    const updated = new Set(this.selectedBenefits);

    if (updated.has(benefit)) {
      updated.delete(benefit);
    } else {
      updated.add(benefit);
    }

    this.selectedBenefits = updated;
  }

  toggleTasting(tasting: string): void {
    const updated = new Set(this.selectedTastings);

    if (updated.has(tasting)) {
      updated.delete(tasting);
    } else {
      updated.add(tasting);
    }

    this.selectedTastings = updated;
  }

  search(): void {
    this.hasSearched = true;
    this.loadingRecommendations = true;
    this.recommendationError = null;
    this.recommendations = [];

    const benefits = [...this.selectedBenefits]
      .map((label) => this.benefitCodes[label])
      .filter(Boolean);

    const notes = [...this.selectedTastings]
      .map((label) => this.tastingCodes[label])
      .filter(Boolean);

    const filters = { benefits, notes, sort: 'asc' as const };

    let teaFailed = false;
    let infusionFailed = false;

    forkJoin({
      teas: this.catalogApi.getTeas(1, 50, filters).pipe(
        catchError((error) => {
          teaFailed = true;
          console.error('Error al recomendar tés:', error);
          return of(null);
        }),
      ),
      infusions: this.catalogApi.getInfusions(1, 50, filters).pipe(
        catchError((error) => {
          infusionFailed = true;
          console.error('Error al recomendar infusiones:', error);
          return of(null);
        }),
      ),
    }).subscribe(({ teas, infusions }) => {
      const teaItems: TeaRecommendation[] = (teas?.data ?? []).map((item) => ({
        ...item,
        recommendationKind: 'Té',
      }));

      const infusionItems: InfusionRecommendation[] = (infusions?.data ?? []).map((item) => ({
        ...item,
        recommendationKind: 'Infusión',
      }));

      this.recommendations = [...teaItems, ...infusionItems].sort((a, b) =>
        a.name.localeCompare(b.name, 'es'),
      );

      this.loadingRecommendations = false;

      if (teaFailed && infusionFailed) {
        this.recommendationError =
          'No se han podido consultar los catálogos. Comprueba que el servidor esté disponible.';
      } else if (teaFailed) {
        this.recommendationError =
          'No se ha podido consultar el catálogo de tés. Se muestran las infusiones disponibles.';
      } else if (infusionFailed) {
        this.recommendationError =
          'No se ha podido consultar el catálogo de infusiones. Se muestran los tés disponibles.';
      }

      this.cdr.markForCheck();
    });
  }


  isFavorite(item: RecommendationItem): boolean {
    return this.favorites.isFavorite(this.isTea(item) ? 'tea' : 'infusion', item.id);
  }

  toggleFavorite(item: RecommendationItem): void {
    this.favorites.toggleFavorite(this.isTea(item) ? 'tea' : 'infusion', item.id);
  }

  openStores(item: RecommendationItem): void {
    this.storeModal.open(this.isTea(item) ? 'tea' : 'infusion', item.id);
  }

  isTea(item: RecommendationItem): item is TeaRecommendation {
    return item.recommendationKind === 'Té';
  }

  trackRecommendation(_index: number, item: RecommendationItem): string {
    return `${item.recommendationKind}-${item.id}`;
  }

  isTeaPreparation(
    preparation: TeaPreparationSummary | InfusionPreparationApi,
  ): preparation is TeaPreparationSummary {
    return 'waterVolumeMl' in preparation;
  }
}
