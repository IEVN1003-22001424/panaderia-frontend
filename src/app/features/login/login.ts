
import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import Swal from 'sweetalert2';

import { AuthService } from '../../core/services/auth';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {

  private authService = inject(AuthService);
  private router = inject(Router);

  correo = '';
  password = '';

  cargando = signal(false);
  mostrarPassword = signal(false);
  error = signal('');

  private toast = Swal.mixin({
    toast: true,
    position: 'top',
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true
  });

  iniciarSesion(): void {

    if (this.cargando()) return;

    if (!this.correo.trim() || !this.password) {
      this.toast.fire({
        icon: 'warning',
        title: 'Por favor, ingresa tu correo y contraseña.'
      });
      return;
    }

    this.cargando.set(true);
    this.error.set('');

    this.authService.iniciarSesion({
      correo: this.correo.trim(),
      password: this.password
    })
    .pipe(
      finalize(() => this.cargando.set(false))
    )
    .subscribe({
      next: respuesta => {

        this.password = '';

        if (
          respuesta.usuario.roles.includes('administrador')
        ) {
          this.router.navigateByUrl('/admin/dashboard');
        } else {
          this.router.navigateByUrl('/');
        }
      },

      error: err => {
        console.error(
          'Error de autenticación. Código:',
          err.status
        );

        if (err.status === 401) {
          this.toast.fire({
            icon: 'error',
            title: 'Correo o contraseña incorrectos.'
          });
        } else {
          this.toast.fire({
            icon: 'error',
            title: 'No fue posible iniciar sesión. Inténtalo nuevamente.'
          });
        }
      }
    });
  }
}
