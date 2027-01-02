import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef, HostListener } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CatalogApi, InfusionCatalogFilters } from '../services/catalog-api';
import { CatalogPagination, Infusion, InfusionCatalogItem } from '../models/catalog.models';
import { FavoritesService } from '../services/favorites';
import { StoreModalService } from '../services/store-modal';

@Component({ selector: 'app-infusiones', standalone: true, imports: [], templateUrl: './infusiones.html', styleUrl: './infusiones.css' })
export class Infusiones implements OnInit, OnDestroy {
  private readonly catalogApi = inject(CatalogApi);
  readonly favorites = inject(FavoritesService);
  private readonly storeModal = inject(StoreModalService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private searchTimer: ReturnType<typeof setTimeout> | null = null;
  private routeSubscription: { unsubscribe(): void } | null = null;
  private loadSubscription: { unsubscribe(): void } | null = null;

  infusiones: Infusion[] = [];
  pagination: CatalogPagination | null = null;
  cargando = false;
  errorMessage: string | null = null;
  readonly pageSize = 9;
  searchTerm = '';
  selectedBenefits = new Set<string>();
  selectedNotes = new Set<string>();
  sort: 'asc' | 'desc' = 'asc';
  openPanel: 'filters' | 'sort' | null = null;

  readonly benefitOptions = [
    { code: 'animo', label: 'Estado de ánimo' }, { code: 'mental', label: 'Fatiga mental' },
    { code: 'gripe', label: 'Congestión y resfriado' }, { code: 'circulacion', label: 'Circulación' },
    { code: 'detox', label: 'Detox' }, { code: 'antioxidante', label: 'Antioxidante' },
    { code: 'peso', label: 'Control de peso' }, { code: 'digestivo', label: 'Sistema digestivo' },
    { code: 'energia', label: 'Energía' }, { code: 'articular', label: 'Inflamación articular' },
    { code: 'inmune', label: 'Sistema inmune' }, { code: 'relajante', label: 'Relajación' },
  ];
  readonly noteOptions = [
    { code: 'hyf', label: 'Herbal y floral' }, { code: 'dulce', label: 'Dulce' },
    { code: 'afrutado', label: 'Afrutado' }, { code: 'secos', label: 'Frutos secos' },
    { code: 'umami', label: 'Umami y marino' }, { code: 'fresco', label: 'Fresco' },
    { code: 'lacteo', label: 'Lácteo' }, { code: 'terroso', label: 'Terroso' },
    { code: 'robusto', label: 'Robusto' }, { code: 'madera', label: 'Madera' },
    { code: 'citrico', label: 'Cítrico' }, { code: 'especiado', label: 'Especiado' },
    { code: 'acido', label: 'Ácido' }, { code: 'cacao', label: 'Cacao' },
    { code: 'cremoso', label: 'Cremoso' }, { code: 'balsamico', label: 'Balsámico' },
    { code: 'anisado', label: 'Anisado' }, { code: 'tostado', label: 'Tostado' }, { code: 'maltoso', label: 'Maltoso' },
  ];

  ngOnInit(): void {
    this.routeSubscription = this.route.queryParamMap.subscribe((params) => {
      this.searchTerm = params.get('search') ?? '';
      this.selectedBenefits = new Set((params.get('benefits') ?? '').split(',').filter(Boolean));
      this.selectedNotes = new Set((params.get('notes') ?? '').split(',').filter(Boolean));
      this.sort = params.get('sort') === 'desc' ? 'desc' : 'asc';
      this.cargarInfusiones(1, false);
    });
  }

  ngOnDestroy(): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.routeSubscription?.unsubscribe();
    this.loadSubscription?.unsubscribe();
  }

  @HostListener('window:scroll') onWindowScroll(): void {
    if (!this.pagination || this.cargando || this.pagination.page >= this.pagination.totalPages) return;
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 500) {
      this.cargarInfusiones(this.pagination.page + 1, true);
    }
  }
  get hasFilters(): boolean {
    return this.searchTerm.trim() !== '' || this.activeFilterCount > 0;
  }

  get activeFilterCount(): number { return this.selectedBenefits.size + this.selectedNotes.size; }
  isSelected(group: 'benefits' | 'notes', value: string): boolean {
    return (group === 'benefits' ? this.selectedBenefits : this.selectedNotes).has(value);
  }
  toggleFilter(group: 'benefits' | 'notes', value: string): void {
    const updated = new Set(group === 'benefits' ? this.selectedBenefits : this.selectedNotes);
    updated.has(value) ? updated.delete(value) : updated.add(value);
    if (group === 'benefits') this.selectedBenefits = updated; else this.selectedNotes = updated;
    this.applyFilters();
  }
  togglePanel(panel: 'filters' | 'sort'): void { this.openPanel = this.openPanel === panel ? null : panel; }
  setSort(value: 'asc' | 'desc'): void { this.sort = value; this.openPanel = null; this.applyFilters(); }
  onSearchChange(value: string): void {
    this.searchTerm = value;
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.applyFilters(), 350);
  }
  applyFilters(): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: {
      search: this.searchTerm.trim() || null,
      benefits: this.selectedBenefits.size ? [...this.selectedBenefits].join(',') : null,
      notes: this.selectedNotes.size ? [...this.selectedNotes].join(',') : null,
      sort: this.sort === 'asc' ? null : this.sort,
    }, queryParamsHandling: 'merge' });
  }
  clearFilters(): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTerm = ''; this.selectedBenefits.clear(); this.selectedNotes.clear(); this.sort = 'asc';
    this.applyFilters();
  }

  private getFilters(): InfusionCatalogFilters {
    return {
      search: this.searchTerm,
      benefits: [...this.selectedBenefits],
      notes: [...this.selectedNotes],
      sort: this.sort,
    };
  }
  isFavorite(infusionId: number): boolean {
    return this.favorites.isFavorite('infusion', infusionId);
  }

  toggleFavorite(infusionId: number): void {
    this.favorites.toggleFavorite('infusion', infusionId);
  }

  openStores(infusionId: number): void {
    this.storeModal.open('infusion', infusionId);
  }

  private aInfusion(item: InfusionCatalogItem): Infusion {
    const preparations = item.preparations ?? [];
    const prep = preparations.find((p) => p.isPrimary) ?? preparations[0];

    return {
      id: item.id,
      nombre: item.name,
      descripcion: item.description ?? '',
      tipo: (item.plantParts ?? []).join(', '),
      beneficios: (item.benefits ?? []).map((b) => b.label).join(', '),
      notaDeCata: (item.tastingNotes ?? []).map((n) => n.label).join(', '),
      preparacion: {
        temperatura: prep?.temperature ?? '—',
        tiempo: prep?.time ?? '—',
        cantidad: prep?.quantity ?? '—',
      },
    };
  }

  cargarInfusiones(page: number, append = false): void {
    // Al hacer scroll se espera a la carga en curso; un filtro nuevo la sustituye.
    if (append && this.cargando) return;
    this.loadSubscription?.unsubscribe();
    if (!append) {
      this.infusiones = [];
      this.pagination = null;
    }
    this.cargando = true; this.errorMessage = null; this.cdr.markForCheck();
   this.loadSubscription = this.catalogApi.getInfusions(page, this.pageSize, this.getFilters()).subscribe({
      next: (response) => {
        const mapped = response.data.map((item) => this.aInfusion(item));
        this.infusiones = append ? [...this.infusiones, ...mapped] : mapped;
        this.pagination = response.pagination; this.cargando = false; this.cdr.markForCheck();
        if (append && this.pagination.page < this.pagination.totalPages && document.documentElement.scrollHeight <= window.innerHeight + 80) {
          queueMicrotask(() => this.cargarInfusiones(this.pagination!.page + 1, true));
        }
      },
      error: (error: unknown) => {
        console.error('Error al cargar el catálogo de infusiones:', error);
        this.errorMessage = 'No se ha podido cargar el catálogo. Comprueba que el servidor esté funcionando e inténtalo de nuevo.';
        this.cargando = false; this.cdr.markForCheck();
      },
    });
  }

  retry(): void { this.cargarInfusiones(this.pagination?.page ?? 1, this.infusiones.length > 0); }
}
