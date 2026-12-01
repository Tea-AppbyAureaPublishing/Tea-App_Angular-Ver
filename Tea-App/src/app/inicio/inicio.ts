import { Component, ChangeDetectorRef, inject } from '@angular/core';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { CatalogApi, InfusionCatalogItem } from '../services/catalog-api';
import { TeaCatalogItem } from '../models/catalog.models';

type RecommendationItem = (TeaCatalogItem | InfusionCatalogItem) & { recommendationKind: 'Té' | 'Infusión' };

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [],
  templateUrl: './inicio.html',
  styleUrl: './inicio.css',
})
export class Inicio {
  private readonly catalogApi = inject(CatalogApi);
  private readonly cdr = inject(ChangeDetectorRef);
  private selectedBenefits = new Set<string>();
  private selectedTastings = new Set<string>();

  recommendations: RecommendationItem[] = [];
  hasSearched = false;
  loadingRecommendations = false;
  recommendationError: string | null = null;

  private readonly benefitCodes: Record<string, string> = {
    'Estado de ánimo': 'animo', 'Fatiga Mental': 'mental', 'Sistema Digestivo': 'digestivo',
    Detox: 'detox', Antioxidante: 'antioxidante', 'Control de Peso': 'peso',
    'Circulación': 'circulacion', Energía: 'energia', 'Congestión y Resfriado': 'gripe',
    'Inflamación Articular': 'articular', 'Sistema Inmune': 'inmune',
  };
  private readonly tastingCodes: Record<string, string> = {
    'Herbal y Floral': 'hyf', Dulce: 'dulce', Afrutado: 'afrutado', 'Frutos Secos': 'secos',
    Fresco: 'fresco', 'Umami y Marino': 'umami', 'Lácteo': 'lacteo', Terroso: 'terroso',
    Robusto: 'robusto', Madera: 'madera',
  };

  isBenefitSelected(benefit: string): boolean { return this.selectedBenefits.has(benefit); }
  isTastingSelected(tasting: string): boolean { return this.selectedTastings.has(tasting); }

  toggleBenefit(benefit: string): void {
    const updated = new Set(this.selectedBenefits);
    updated.has(benefit) ? updated.delete(benefit) : updated.add(benefit);
    this.selectedBenefits = updated;
  }

  toggleTasting(tasting: string): void {
    const updated = new Set(this.selectedTastings);
    updated.has(tasting) ? updated.delete(tasting) : updated.add(tasting);
    this.selectedTastings = updated;
  }

  search(): void {
    this.hasSearched = true;
    this.loadingRecommendations = true;
    this.recommendationError = null;
    this.recommendations = [];

    const benefits = [...this.selectedBenefits].map((label) => this.benefitCodes[label]).filter(Boolean);
    const notes = [...this.selectedTastings].map((label) => this.tastingCodes[label]).filter(Boolean);
    const filters = { benefits, notes, sort: 'asc' as const };

    forkJoin({
      teas: this.catalogApi.getTeas(1, 50, filters).pipe(catchError((error) => { console.error('Error al recomendar tés:', error); return of({ data: [], pagination: { page: 1, limit: 50, total: 0, totalPages: 0 } }); })),
      infusions: this.catalogApi.getInfusions(1, 50, filters).pipe(catchError((error) => { console.error('Error al recomendar infusiones:', error); return of({ data: [], pagination: { page: 1, limit: 50, total: 0, totalPages: 0 } }); })),
    }).subscribe(({ teas, infusions }) => {
      const teaItems: RecommendationItem[] = teas.data.map((item) => ({ ...item, recommendationKind: 'Té' }));
      const infusionItems: RecommendationItem[] = infusions.data.map((item) => ({ ...item, recommendationKind: 'Infusión' }));
      this.recommendations = [...teaItems, ...infusionItems].sort((a, b) => a.name.localeCompare(b.name, 'es'));
      this.loadingRecommendations = false;
      if (teas.data.length === 0 && infusions.data.length === 0) {
        this.recommendationError = 'No se han podido obtener recomendaciones. Comprueba que el servidor esté disponible.';
      }
      this.cdr.markForCheck();
    });
  }

  isTea(item: RecommendationItem): item is TeaCatalogItem & { recommendationKind: 'Té' } {
    return item.recommendationKind === 'Té';
  }

  trackRecommendation(_index: number, item: RecommendationItem): string {
    return `${item.recommendationKind}-${item.id}`;
  }
}
