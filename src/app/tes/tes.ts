import {
  Component,
  OnInit,
  inject,
  ChangeDetectorRef,
  HostListener,
  OnDestroy,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CatalogApi, TeaCatalogFilters } from '../services/catalog-api';
import { CatalogPagination, TeaCatalogItem } from '../models/catalog.models';
import { FavoritesService } from '../services/favorites';
import { StoreModalService } from '../services/store-modal';

@Component({
  selector: 'app-tes',
  standalone: true,
  imports: [],
  templateUrl: './tes.html',
  styleUrl: './tes.css',
})
export class Tes implements OnInit, OnDestroy {
  private readonly catalogApi = inject(CatalogApi);
  readonly favorites = inject(FavoritesService);
  private readonly storeModal = inject(StoreModalService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private searchTimer: ReturnType<typeof setTimeout> | null = null;
  private routeSubscription: { unsubscribe(): void } | null = null;

  teas: TeaCatalogItem[] = [];
  pagination: CatalogPagination | null = null;
  loading = false;
  errorMessage: string | null = null;
  readonly pageSize = 9;
  searchTerm = '';
  selectedTypes = new Set<string>();
  selectedBenefits = new Set<string>();
  selectedNotes = new Set<string>();
  sort: 'asc' | 'desc' = 'asc';
  openPanel: 'filters' | 'sort' | null = null;

  readonly typeOptions = [
    'Té Blanco',
    'Té Verde',
    'Té Amarillo',
    'Té Oolong',
    'Té Negro',
    'Té Pu-erh',
  ];
  readonly benefitOptions = [
    { code: 'animo', label: 'Estado de ánimo' },
    { code: 'mental', label: 'Fatiga mental' },
    { code: 'gripe', label: 'Congestión y resfriado' },
    { code: 'circulacion', label: 'Circulación' },
    { code: 'detox', label: 'Detox' },
    { code: 'antioxidante', label: 'Antioxidante' },
    { code: 'peso', label: 'Control de peso' },
    { code: 'digestivo', label: 'Sistema digestivo' },
    { code: 'energia', label: 'Energía' },
    { code: 'articular', label: 'Inflamación articular' },
    { code: 'inmune', label: 'Sistema inmune' },
    { code: 'relajante', label: 'Relajación' },
  ];
  readonly noteOptions = [
    { code: 'hyf', label: 'Herbal y floral' },
    { code: 'dulce', label: 'Dulce' },
    { code: 'afrutado', label: 'Afrutado' },
    { code: 'secos', label: 'Frutos secos' },
    { code: 'umami', label: 'Umami y marino' },
    { code: 'fresco', label: 'Fresco' },
    { code: 'lacteo', label: 'Lácteo' },
    { code: 'terroso', label: 'Terroso' },
    { code: 'robusto', label: 'Robusto' },
    { code: 'madera', label: 'Madera' },
    { code: 'citrico', label: 'Cítrico' },
    { code: 'especiado', label: 'Especiado' },
    { code: 'acido', label: 'Ácido' },
    { code: 'cacao', label: 'Cacao' },
    { code: 'cremoso', label: 'Cremoso' },
    { code: 'balsamico', label: 'Balsámico' },
    { code: 'anisado', label: 'Anisado' },
    { code: 'tostado', label: 'Tostado' },
    { code: 'maltoso', label: 'Maltoso' },
  ];

  ngOnInit(): void {
    this.routeSubscription = this.route.queryParamMap.subscribe((params) => {
      this.searchTerm = params.get('search') ?? '';
      this.selectedBenefits = new Set((params.get('benefits') ?? '').split(',').filter(Boolean));
      this.selectedNotes = new Set((params.get('notes') ?? '').split(',').filter(Boolean));
      this.selectedTypes = new Set((params.get('types') ?? '').split(',').filter(Boolean));
      this.sort = params.get('sort') === 'desc' ? 'desc' : 'asc';
      this.loadTeas(1, false);
    });
  }

  ngOnDestroy(): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.routeSubscription?.unsubscribe();
  }

  @HostListener('window:scroll')
  onWindowScroll(): void {
    if (!this.pagination || this.loading || this.pagination.page >= this.pagination.totalPages) return;
    const nearBottom =
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 500;
    if (nearBottom) this.loadTeas(this.pagination.page + 1, true);
  }

  get activeFilterCount(): number {
    return this.selectedTypes.size + this.selectedBenefits.size + this.selectedNotes.size;
  }

  isSelected(group: 'types' | 'benefits' | 'notes', value: string): boolean {
    return (
      group === 'types'
        ? this.selectedTypes
        : group === 'benefits'
          ? this.selectedBenefits
          : this.selectedNotes
    ).has(value);
  }

  toggleFilter(group: 'types' | 'benefits' | 'notes', value: string): void {
    const current =
      group === 'types'
        ? this.selectedTypes
        : group === 'benefits'
          ? this.selectedBenefits
          : this.selectedNotes;
    const updated = new Set(current);
    updated.has(value) ? updated.delete(value) : updated.add(value);
    if (group === 'types') this.selectedTypes = updated;
    else if (group === 'benefits') this.selectedBenefits = updated;
    else this.selectedNotes = updated;
    this.applyFilters();
  }

  togglePanel(panel: 'filters' | 'sort'): void {
    this.openPanel = this.openPanel === panel ? null : panel;
  }

  setSort(value: 'asc' | 'desc'): void {
    this.sort = value;
    this.openPanel = null;
    this.applyFilters();
  }

  onSearchChange(value: string): void {
    this.searchTerm = value;
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.applyFilters(), 350);
  }

  applyFilters(): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        search: this.searchTerm.trim() || null,
        types: this.selectedTypes.size ? [...this.selectedTypes].join(',') : null,
        benefits: this.selectedBenefits.size ? [...this.selectedBenefits].join(',') : null,
        notes: this.selectedNotes.size ? [...this.selectedNotes].join(',') : null,
        sort: this.sort === 'asc' ? null : this.sort,
      },
      queryParamsHandling: 'merge',
    });
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.selectedTypes.clear();
    this.selectedBenefits.clear();
    this.selectedNotes.clear();
    this.sort = 'asc';
    this.applyFilters();
  }

  private getFilters(): TeaCatalogFilters {
    return {
      search: this.searchTerm,
      types: [...this.selectedTypes],
      benefits: [...this.selectedBenefits],
      notes: [...this.selectedNotes],
      sort: this.sort,
    };
  }

  isFavorite(teaId: number): boolean {
    return this.favorites.isFavorite('tea', teaId);
  }

  toggleFavorite(teaId: number): void {
    this.favorites.toggleFavorite('tea', teaId);
  }

  /** Abre las opciones de compra sin abandonar el catálogo. */
  openStores(teaId: number): void {
    this.storeModal.open('tea', teaId);
  }

  loadTeas(page: number, append = false): void {
    if (this.loading) return;
    this.loading = true;
    this.errorMessage = null;
    this.cdr.markForCheck();
    this.catalogApi.getTeas(page, this.pageSize, this.getFilters()).subscribe({
      next: (response) => {
        this.teas = append ? [...this.teas, ...response.data] : response.data;
        this.pagination = response.pagination;
        this.loading = false;
        this.cdr.markForCheck();
        // If the first batch is shorter than the viewport, fill it progressively until scroll is possible.
        if (
          append &&
          this.pagination.page < this.pagination.totalPages &&
          document.documentElement.scrollHeight <= window.innerHeight + 80
        ) {
          queueMicrotask(() => this.loadTeas(this.pagination!.page + 1, true));
        }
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

  retry(): void {
    this.loadTeas(this.pagination?.page ?? 1, this.teas.length > 0);
  }
}
