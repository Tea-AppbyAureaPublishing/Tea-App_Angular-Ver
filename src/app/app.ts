import { Component, inject } from '@angular/core';
import { RouterOutlet, Router } from '@angular/router';
import { FavoritesService } from './services/favorites';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet], 
  templateUrl: './app.html',
  styleUrls: ['./app.css']
})
export class App {
  title = 'Tea-App';
  readonly favorites = inject(FavoritesService);
  private readonly router = inject(Router);

  goToLogin(): void {
    this.favorites.dismissLoginPrompt();
    this.router.navigate(['/login']);
  }

  goToRegister(): void {
    this.favorites.dismissLoginPrompt();
    this.router.navigate(['/registro']);
  }
}