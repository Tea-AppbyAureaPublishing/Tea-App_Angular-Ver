import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FavoritesService } from '../../services/favorites';
import { FavoriteType } from '../../models/favorites.models';

@Component({
  selector: 'app-favoritos',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './favoritos.html',
  styleUrl: './favoritos.css',
})
export class Favoritos {
  readonly favorites = inject(FavoritesService);

  removeFavorite(type: FavoriteType, itemId: number): void {
    this.favorites.toggleFavorite(type, itemId);
  }

  retryLoad(): void {
    this.favorites.load();
  }
}