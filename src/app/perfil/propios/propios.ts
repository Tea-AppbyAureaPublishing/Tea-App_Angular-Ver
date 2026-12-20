import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Auth } from '../../services/auth';

type PersonalTeaType = 'TEA' | 'INFUSION';

interface PersonalTeaOption {
  id: number;
  code: string;
  label: string;
}

interface PersonalTeaPreparation {
  id?: number;
  name: string;
  method: string;
  temperature: string;
  time: string;
  quantity: string;
  instructions: string;
}

interface PersonalTeaRecord {
  id: number;
  name: string;
  type: PersonalTeaType;
  description: string | null;
  benefits: { benefit: PersonalTeaOption }[];
  tastingNotes: { tastingNote: PersonalTeaOption }[];
  preparations: PersonalTeaPreparation[];
  createdAt?: string;
  updatedAt?: string;
}

interface PersonalTeaResponse {
  data: PersonalTeaRecord[];
}

interface PersonalTeaMutationResponse {
  message: string;
  data: PersonalTeaRecord;
}

interface PersonalTeaPayload {
  name: string;
  type: PersonalTeaType;
  description: string | null;
  benefitIds: number[];
  tastingNoteIds: number[];
  preparations: {
    name?: string;
    method?: string | null;
    temperature?: string | null;
    time?: string | null;
    quantity?: string | null;
    instructions?: string | null;
  }[];
}

@Component({
  selector: 'app-propios',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './propios.html',
  styleUrl: './propios.css',
})
export class Propios implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(Auth);
  private readonly cdr = inject(ChangeDetectorRef);

  private readonly apiUrl = environment.apiUrl;

  records: PersonalTeaRecord[] = [];
  benefitsOptions: PersonalTeaOption[] = [];
  tastingNotesOptions: PersonalTeaOption[] = [];

  loading = false;
  saving = false;
  deleting = false;

  showForm = false;
  editingId: number | null = null;

  errorMessage = '';
  successMessage = '';

  recordToDelete: PersonalTeaRecord | null = null;

  name = '';
  type: PersonalTeaType = 'TEA';
  description = '';

  // Beneficios y notas de cata: se eligen pulsando las etiquetas
  selectedBenefitIds = new Set<number>();
  selectedTastingNoteIds = new Set<number>();

  preparations: PersonalTeaPreparation[] = [];
  prepOpen = false;

  ngOnInit(): void {
    this.loadOptions();
    this.loadRecords();
  }

  private getHeaders(): HttpHeaders {
    return new HttpHeaders({
      Authorization: `Bearer ${this.auth.getToken()}`,
    });
  }

  loadOptions(): void {
    const headers = this.getHeaders();

    this.http.get<{ data: PersonalTeaOption[] }>(
      `${this.apiUrl}/benefits`,
      { headers }
    ).subscribe({
      next: response => {
        this.benefitsOptions = response.data;
        this.cdr.detectChanges();
      },
      error: error => {
        this.errorMessage = this.getErrorMessage(
          error,
          'No se pudieron cargar los beneficios.'
        );
        this.cdr.detectChanges();
      }
    });

    this.http.get<{ data: PersonalTeaOption[] }>(
      `${this.apiUrl}/tasting-notes`,
      { headers }
    ).subscribe({
      next: response => {
        this.tastingNotesOptions = response.data;
        this.cdr.detectChanges();
      },
      error: error => {
        this.errorMessage = this.getErrorMessage(
          error,
          'No se pudieron cargar las notas de cata.'
        );
        this.cdr.detectChanges();
      }
    });
  }

  loadRecords(): void {
    this.loading = true;
    this.errorMessage = '';

    this.http.get<PersonalTeaResponse>(
      `${this.apiUrl}/personal-teas`,
      { headers: this.getHeaders() }
    ).subscribe({
      next: response => {
        this.records = response.data;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: error => {
        this.errorMessage = this.getErrorMessage(
          error,
          'No se pudieron cargar tus tés propios.'
        );
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  startCreate(): void {
    this.resetForm();
    this.showForm = true;
  }

  startEdit(record: PersonalTeaRecord): void {
    this.resetForm();

    this.editingId = record.id;
    this.name = record.name;
    this.type = record.type;
    this.description = record.description ?? '';

    this.selectedBenefitIds = new Set(
      record.benefits.map(item => item.benefit.id)
    );

    this.selectedTastingNoteIds = new Set(
      record.tastingNotes.map(item => item.tastingNote.id)
    );

    this.preparations = record.preparations.map(item => ({
      id: item.id,
      name: item.name ?? '',
      method: item.method ?? '',
      temperature: item.temperature ?? '',
      time: item.time ?? '',
      quantity: item.quantity ?? '',
      instructions: item.instructions ?? '',
    }));

    this.prepOpen = this.preparations.length > 0;
    this.showForm = true;
  }

  cancelForm(): void {
    this.showForm = false;
    this.resetForm();
  }

  private resetForm(): void {
    this.editingId = null;
    this.name = '';
    this.type = 'TEA';
    this.description = '';
    this.selectedBenefitIds = new Set<number>();
    this.selectedTastingNoteIds = new Set<number>();
    this.preparations = [];
    this.prepOpen = false;
    this.errorMessage = '';
  }

  // ---------- Beneficios y notas de cata (etiquetas) ----------

  toggleBenefit(id: number): void {
    if (this.selectedBenefitIds.has(id)) {
      this.selectedBenefitIds.delete(id);
    } else {
      this.selectedBenefitIds.add(id);
    }
  }

  toggleTastingNote(id: number): void {
    if (this.selectedTastingNoteIds.has(id)) {
      this.selectedTastingNoteIds.delete(id);
    } else {
      this.selectedTastingNoteIds.add(id);
    }
  }

  // ---------- Preparación (desplegable) ----------

  get filledPreparationsCount(): number {
    return this.preparations.filter(preparation =>
      Object.values(preparation).some(value =>
        typeof value === 'string' && value.trim() !== ''
      )
    ).length;
  }

  get preparationSummary(): string {
    const count = this.filledPreparationsCount;

    if (count === 0) {
      return 'Opcionalmente añade preparación';
    }

    return count === 1 ? '1 preparación añadida' : `${count} preparaciones añadidas`;
  }

  togglePreparations(): void {
    this.prepOpen = !this.prepOpen;

    if (this.prepOpen && this.preparations.length === 0) {
      this.addPreparation();
    }
  }

  addPreparation(): void {
    this.preparations.push({
      name: '',
      method: '',
      temperature: '',
      time: '',
      quantity: '',
      instructions: '',
    });
  }

  removePreparation(index: number): void {
    this.preparations.splice(index, 1);
  }

  save(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (this.name.trim().length < 2) {
      this.errorMessage = 'El nombre debe tener al menos 2 caracteres.';
      return;
    }

    const validPreparations = this.preparations.filter(preparation =>
      Object.values(preparation).some(value =>
        typeof value === 'string' && value.trim() !== ''
      )
    );

    const preparationWithoutName = validPreparations.some(
      preparation => !preparation.name.trim()
    );

    if (preparationWithoutName) {
      this.errorMessage = 'Cada preparación debe tener un nombre.';
      return;
    }

    const payload: PersonalTeaPayload = {
      name: this.name.trim(),
      type: this.type,
      description: this.description.trim() || null,
      benefitIds: Array.from(this.selectedBenefitIds),
      tastingNoteIds: Array.from(this.selectedTastingNoteIds),
      preparations: validPreparations.map(preparation => ({
        name: preparation.name.trim(),
        method: preparation.method.trim() || null,
        temperature: preparation.temperature.trim() || null,
        time: preparation.time.trim() || null,
        quantity: preparation.quantity.trim() || null,
        instructions: preparation.instructions.trim() || null,
      })),
    };

    this.saving = true;

    const request = this.editingId === null
      ? this.http.post<PersonalTeaMutationResponse>(
          `${this.apiUrl}/personal-teas`,
          payload,
          { headers: this.getHeaders() }
        )
      : this.http.patch<PersonalTeaMutationResponse>(
          `${this.apiUrl}/personal-teas/${this.editingId}`,
          payload,
          { headers: this.getHeaders() }
        );

    request.subscribe({
      next: response => {
        this.saving = false;
        this.showForm = false;
        this.resetForm();

        this.successMessage = response.message ||
          'El registro se ha guardado correctamente.';

        this.loadRecords();
        this.cdr.detectChanges();
      },
      error: error => {
        this.saving = false;
        this.errorMessage = this.getErrorMessage(
          error,
          'No se pudo guardar el registro.'
        );
        this.cdr.detectChanges();
      }
    });
  }

  askDelete(record: PersonalTeaRecord): void {
    this.recordToDelete = record;
  }

  cancelDelete(): void {
    this.recordToDelete = null;
  }

  confirmDelete(): void {
    if (!this.recordToDelete || this.deleting) {
      return;
    }

    const id = this.recordToDelete.id;
    this.deleting = true;
    this.errorMessage = '';

    this.http.delete<PersonalTeaMutationResponse>(
      `${this.apiUrl}/personal-teas/${id}`,
      { headers: this.getHeaders() }
    ).subscribe({
      next: response => {
        this.records = this.records.filter(record => record.id !== id);
        this.recordToDelete = null;
        this.deleting = false;

        this.successMessage = response.message ||
          'El registro se ha eliminado correctamente.';
        this.cdr.detectChanges();
      },
      error: error => {
        this.errorMessage = this.getErrorMessage(
          error,
          'No se pudo eliminar el registro.'
        );
        this.deleting = false;
        this.recordToDelete = null;
        this.cdr.detectChanges();
      }
    });
  }

  getTypeLabel(type: PersonalTeaType): string {
    return type === 'TEA' ? 'Té' : 'Infusión';
  }

  private getErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      return error.error?.message || fallback;
    }

    return fallback;
  }
}