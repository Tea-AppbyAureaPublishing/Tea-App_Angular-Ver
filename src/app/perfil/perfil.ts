import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { Auth, User } from '../services/auth';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './perfil.html',
  styleUrl: './perfil.css',
})
export class Perfil implements OnInit {
  user = {
    nombre: '',
    email: '',
    avatar: '/images/favicon.svg',
  };

  isLoading = true;
  errorMessage = '';

  isEditing = false;

  editForm = {
    nombre: '',
    email: '',
    password: '',
    confirmPassword: '',
  };

  showLogoutModal = false;

  constructor(
    private router: Router,
    private auth: Auth,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.cdr.markForCheck();

    this.auth.getProfile().subscribe({
      next: (user: User) => {
        this.user.nombre = user.name;
        this.user.email = user.email;
        this.isLoading = false;

        this.cdr.markForCheck();
      },

      error: (error) => {
        this.isLoading = false;

        if (error.status === 401) {
          this.auth.logout();
          this.router.navigate(['/login']);
          return;
        }

        this.errorMessage = 'No se ha podido cargar tu perfil. Inténtalo de nuevo.';

        this.cdr.markForCheck();
      },
    });
  }

  openEditModal(): void {
    this.editForm = {
      nombre: this.user.nombre,
      email: this.user.email,
      password: '',
      confirmPassword: '',
    };

    this.isEditing = true;
  }

  closeEditModal(): void {
    this.isEditing = false;
  }

  saveProfile(): void {
    if (this.editForm.password !== this.editForm.confirmPassword) {
      alert('Las contraseñas no coinciden');
      return;
    }

    // La actualización real se implementará en la siguiente fase.
    this.user.nombre = this.editForm.nombre;
    this.user.email = this.editForm.email;
    this.isEditing = false;
  }

  openLogoutModal(): void {
    this.showLogoutModal = true;
  }

  cancelLogout(): void {
    this.showLogoutModal = false;
  }

  confirmLogout(): void {
    this.showLogoutModal = false;
    this.auth.logout();
    this.router.navigate(['/inicio']);
  }
}
