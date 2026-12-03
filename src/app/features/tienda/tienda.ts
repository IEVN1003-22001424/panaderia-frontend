
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import Swal from 'sweetalert2';

import { TiendaService } from '../../core/services/tienda.service';
import { CarritoService } from '../../core/services/carrito.service';
import { PanTienda } from '../../core/models/tienda.model';

@Component({
  selector: 'app-tienda',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './tienda.html'
})
export class Tienda implements OnInit {
  private readonly api = inject(TiendaService);

  readonly carrito = inject(CarritoService);

  readonly panes = signal<PanTienda[]>([]);
  readonly busqueda = signal('');
  readonly cargando = signal(false);
  readonly error = signal('');
  readonly aviso = signal('');

  readonly productoAgregado = signal<number | null>(null);

  private temporizadorProducto?: number;

  private readonly toast = Swal.mixin({
    toast: true,
    position: 'top',
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
    width: '450px',
    padding: '20px',
    customClass: {
      popup: 'toast-grande',
      title: 'toast-titulo'
    }
  });

  readonly filtrados = computed(() =>
    this.panes().filter(p =>
      `${p.nombre} ${p.clave} ${p.descripcion}`
        .toLocaleLowerCase()
        .includes(
          this.busqueda()
            .trim()
            .toLocaleLowerCase()
        )
    )
  );

  readonly imagenRespaldo =
    'data:image/svg+xml,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360">' +
      '<rect width="480" height="360" fill="#F2EFE6"/>' +
      '<text x="240" y="185" text-anchor="middle" fill="#5A3E2B" font-size="24" font-family="sans-serif">' +
      'Sin fotografía' +
      '</text>' +
      '</svg>'
    );

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set('');

    this.api.listar().subscribe({
      next: r => {
        const panes = (r.productos ?? []).filter(
          p =>
            Number.isInteger(p.id) &&
            Number.isFinite(p.precio)
        );

        this.panes.set(panes);
        this.carrito.sincronizar(panes);
        this.cargando.set(false);
      },

      error: (e: HttpErrorResponse) => {
        const mensaje =
          e.status === 0
            ? 'No pudimos conectar con la tienda en este momento. Intenta de nuevo más tarde.'
            : 'No fue posible cargar los productos.';

        this.error.set(mensaje);
        this.cargando.set(false);

        this.toast.fire({
          icon: 'error',
          title: mensaje
        });
      }
    });
  }

  agregar(p: PanTienda): void {
    const agregado = this.carrito.agregar(p);

    if (!agregado) {
      this.toast.fire({
        icon: 'warning',
        title: 'No hay más unidades disponibles.'
      });
      return;
    }

    this.productoAgregado.set(p.id);

    this.toast.fire({
      icon: 'success',
      title: `${p.nombre} agregado al carrito.`
    });

    if (this.temporizadorProducto) {
      window.clearTimeout(this.temporizadorProducto);
    }

    this.temporizadorProducto = window.setTimeout(() => {
      this.productoAgregado.set(null);
      this.aviso.set('');
    }, 1400);
  }

  imagenFallida(event: Event): void {
    const img = event.target;

    if (img instanceof HTMLImageElement) {
      img.onerror = null;
      img.src = this.imagenRespaldo;
    }
  }

  moneda(n: number): string {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(n);
  }
}
