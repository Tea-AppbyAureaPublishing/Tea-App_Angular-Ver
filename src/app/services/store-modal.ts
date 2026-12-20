import { Injectable, signal } from '@angular/core';

export type StoreProductType = 'tea' | 'infusion';

export interface StoreModalRequest {
  type: StoreProductType;
  id: number;
}

@Injectable({ providedIn: 'root' })
export class StoreModalService {
  readonly request = signal<StoreModalRequest | null>(null);

  open(type: StoreProductType, id: number): void {
    if (Number.isInteger(id) && id > 0) this.request.set({ type, id });
  }

  close(): void {
    this.request.set(null);
  }
}
