import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CarritoService } from '../../core/services/carrito.service';
import { TiendaService } from '../../core/services/tienda.service';

@Component({
  selector: 'app-carrito',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './carrito.html'
})
export class Carrito implements OnInit {
  readonly carrito = inject(CarritoService);
  private readonly api = inject(TiendaService);
  readonly cargando = signal(false);
  readonly error = signal('');
  readonly aviso = signal('');
  readonly imagenRespaldo = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="150"><rect width="200" height="150" fill="#F2EFE6"/>' +
    '<text x="100" y="80" text-anchor="middle" fill="#5A3E2B" font-size="13" font-family="sans-serif">Sin fotografía</text></svg>');
  ngOnInit(): void { this.actualizar(); }
  actualizar(): void {
    this.cargando.set(true); this.error.set('');
    this.api.listar().subscribe({
      next: r => {
        const antes = this.carrito.piezas();
        this.carrito.sincronizar(r.productos ?? []);
        if (antes !== this.carrito.piezas()) this.aviso.set('Actualizamos el carrito según las existencias actuales.');
        this.cargando.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.error.set(e.status === 0 ? 'No pudimos conectar con la tienda en este momento. Intenta de nuevo en unos minutos..' : 'No pudimos verificar las existencias.');
        this.cargando.set(false);
      }
    });
  }
  cambiar(id: number, cantidad: number): void { this.carrito.cantidad(id, cantidad); }
  imagenFallida(event: Event): void {
    const img = event.target;
    if (img instanceof HTMLImageElement) { img.onerror = null; img.src = this.imagenRespaldo; }
  }
  moneda(n: number): string { return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n); }
}
