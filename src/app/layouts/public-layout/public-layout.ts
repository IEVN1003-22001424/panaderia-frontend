import { CommonModule } from '@angular/common';
import {
  Component,
  effect,
  inject,
  signal
} from '@angular/core';
import {
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router';

import { ClienteWebService } from '../../core/services/cliente-web.service';
import { CarritoService } from '../../core/services/carrito.service';

@Component({
  selector: 'app-public-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive
  ],
  templateUrl: './public-layout.html'
})
export class PublicLayout {
  readonly cliente = inject(ClienteWebService);
  readonly carrito = inject(CarritoService);

  readonly carritoAnimado = signal(false);

  private piezasAnteriores = this.carrito.piezas();
  private temporizadorCarrito?: number;

  constructor() {
    this.cliente.validarSesion();

    effect(() => {
      const piezasActuales = this.carrito.piezas();

      if (piezasActuales > this.piezasAnteriores) {
        this.animarCarrito();
      }

      this.piezasAnteriores = piezasActuales;
    });
  }

  salir(): void {
    this.cliente.salir();
  }

  private animarCarrito(): void {
    if (this.temporizadorCarrito) {
      window.clearTimeout(this.temporizadorCarrito);
    }

    this.carritoAnimado.set(false);

    window.requestAnimationFrame(() => {
      this.carritoAnimado.set(true);

      this.temporizadorCarrito = window.setTimeout(() => {
        this.carritoAnimado.set(false);
      }, 450);
    });
  }
}
