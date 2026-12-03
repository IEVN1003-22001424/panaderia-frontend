
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import Swal from 'sweetalert2';
import { ClienteWebService } from '../../core/services/cliente-web.service';

@Component({ selector: 'app-cuenta', standalone: true, imports: [CommonModule, FormsModule, RouterLink], templateUrl: './cuenta.html' })
export class Cuenta {
  readonly cliente = inject(ClienteWebService);
  private router = inject(Router);
  private ruta = inject(ActivatedRoute);
  readonly modo = signal<'entrar'|'registro'>('entrar');
  readonly cargando = signal(false);
  readonly error = signal('');
  readonly aviso = signal('');

  private toast = Swal.mixin({
    toast: true,
    position: 'top',
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true
  });

  nombre = ''; apellidos = ''; correo = ''; password = '';

  private destino(): string { return this.ruta.snapshot.queryParamMap.get('volver') === 'checkout' ? '/checkout' : '/tienda'; }

  entrar(): void {
    if (this.cargando()) return;
    this.error.set(''); this.cargando.set(true);
    this.cliente.login(this.correo.trim(), this.password).subscribe({
      next: () => {
        this.password='';
        this.cargando.set(false);
        this.toast.fire({
          icon: 'success',
          title: '¡Sesión iniciada correctamente!'
        });
        void this.router.navigateByUrl(this.destino());
      },
      error: (e: HttpErrorResponse) => {
        this.cargando.set(false);
        this.toast.fire({
          icon: 'error',
          title: e.error?.message || 'No se pudo iniciar sesión.'
        });
      }
    });
  }

  registrar(): void {
    if (this.cargando()) return;
    this.error.set(''); this.cargando.set(true);
    this.cliente.registro({ nombre: this.nombre.trim(), apellidos: this.apellidos.trim(), correo: this.correo.trim(), password: this.password }).subscribe({
      next: () => {
        this.cargando.set(false);
        this.modo.set('entrar');
        this.toast.fire({
          icon: 'success',
          title: 'Cuenta creada. Ya puedes iniciar sesión.'
        });
        this.password='';
      },
      error: (e: HttpErrorResponse) => {
        this.cargando.set(false);
        this.toast.fire({
          icon: 'error',
          title: e.error?.message || 'No se pudo crear la cuenta.'
        });
      }
    });
  }

  salir(): void {
    this.cliente.salir();
    this.aviso.set('');
    this.toast.fire({
      icon: 'success',
      title: 'Tu sesión se cerró correctamente.'
    });
  }
}
