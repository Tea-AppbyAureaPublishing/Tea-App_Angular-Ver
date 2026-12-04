import { Component, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ValidationErrors,
  Validators,
  ReactiveFormsModule,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Auth } from '../services/auth';

@Component({
  selector: 'app-registro',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule, RouterLink],
  templateUrl: './registro.html',
  styleUrls: ['./registro.css'],
})
export class Registro {
  registerForm: FormGroup;

  errorMessage = signal('');
  loading = signal(false);

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private auth: Auth,
  ) {
    this.registerForm = this.fb.group(
      {
        name: ['', [Validators.required, Validators.minLength(2)]],
        email: ['', [Validators.required, Validators.email]],
        password: ['', [Validators.required, Validators.minLength(8)]],
        confirmPassword: ['', [Validators.required]],
      },
      {
        validators: this.passwordMatchValidator,
      },
    );
  }

  passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    return control.get('password')?.value === control.get('confirmPassword')?.value
      ? null
      : { mismatch: true };
  }

  onRegister(): void {
    if (this.registerForm.invalid || this.loading()) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.errorMessage.set('');
    this.loading.set(true);

    const { name, email, password } = this.registerForm.getRawValue();

    this.auth
      .register({
        name,
        email,
        password,
      })
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.router.navigate(['/perfil']);
        },

        error: (err: HttpErrorResponse) => {
          this.loading.set(false);

          if (err.status === 409) {
            this.errorMessage.set('Este correo electrónico ya está registrado.');
          } else if (err.status === 400) {
            this.errorMessage.set(err.error?.message ?? 'Los datos del registro no son válidos.');
          } else if (err.status === 0) {
            this.errorMessage.set('No se puede conectar con el servidor.');
          } else {
            this.errorMessage.set(err.error?.message ?? 'No se ha podido crear la cuenta.');
          }
        },
      });
  }
}
