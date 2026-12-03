import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import Swal from 'sweetalert2';

import { CarritoService } from '../../core/services/carrito.service';
import {
  ClienteWebService,
  PedidoWebConfirmado
} from '../../core/services/cliente-web.service';
import { TiendaService } from '../../core/services/tienda.service';

type TipoEntrega = 'recoger' | 'domicilio' | 'regalo';
type MetodoPago = 'efectivo' | 'tarjeta';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ],
  templateUrl: './checkout.html'
})
export class Checkout {
  readonly carrito = inject(CarritoService);
  readonly cliente = inject(ClienteWebService);
  private readonly tienda = inject(TiendaService);

  readonly cargando = signal(false);
  readonly error = signal('');
  readonly confirmado = signal<PedidoWebConfirmado | null>(null);

  private toast = Swal.mixin({
    toast: true,
    position: 'top',
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true
  });

  aceptarSimulacion = false;

  tipoEntrega: TipoEntrega = 'recoger';
  metodoPago: MetodoPago = 'efectivo';

  destinatarioNombre = '';
  destinatarioTelefono = '';

  calleNumero = '';
  colonia = '';
  codigoPostal = '';
  ciudad = '';
  referencias = '';
  mensajeRegalo = '';

  numeroTarjeta = '';
  titularTarjeta = '';
  expiracion = '';
  cvv = '';

  constructor() {
    this.cliente.validarSesion();

    this.tienda.listar().subscribe({
      next: r => {
        this.carrito.sincronizar(
          r.productos ?? []
        );
      },

      error: () => {
        this.toast.fire({
          icon: 'error',
          title: 'No se pudieron actualizar las existencias. Intenta recargar.'
        });
      }
    });
  }

  cambiarEntrega(tipo: TipoEntrega): void {
    this.tipoEntrega = tipo;
    this.error.set('');
  }

  cambiarMetodoPago(metodo: MetodoPago): void {
    this.metodoPago = metodo;
    this.error.set('');

    if (metodo === 'efectivo') {
      this.numeroTarjeta = '';
      this.titularTarjeta = '';
      this.expiracion = '';
      this.cvv = '';
    }
  }

  formatearTarjeta(valor: string): void {
    const digitos = valor
      .replace(/\D/g, '')
      .slice(0, 16);

    this.numeroTarjeta = digitos.replace(
      /(\d{4})(?=\d)/g,
      '$1 '
    );
  }

  formatearExpiracion(valor: string): void {
    const digitos = valor
      .replace(/\D/g, '')
      .slice(0, 4);

    if (digitos.length <= 2) {
      this.expiracion = digitos;
      return;
    }

    this.expiracion =
      `${digitos.slice(0, 2)}/${digitos.slice(2)}`;
  }

  formatearCvv(valor: string): void {
    this.cvv = valor
      .replace(/\D/g, '')
      .slice(0, 4);
  }

  comprar(): void {
    if (
      this.cargando() ||
      !this.cliente.token() ||
      !this.carrito.renglones().length
    ) {
      return;
    }

    const validacion =
      this.validarFormulario();

    if (validacion) {
      this.toast.fire({
        icon: 'warning',
        title: validacion
      });
      return;
    }

    this.error.set('');
    this.cargando.set(true);

    const productos =
      this.carrito.renglones().map(
        r => ({
          producto_id: r.producto.id,
          cantidad: r.cantidad
        })
      );

    const ultimos4 =
      this.metodoPago === 'tarjeta'
        ? this.numeroTarjeta
            .replace(/\D/g, '')
            .slice(-4)
        : null;

    const pedido = {
      productos,

      tipo_entrega:
        this.tipoEntrega,

      entrega: {
        destinatario_nombre:
          this.tipoEntrega === 'regalo'
            ? this.destinatarioNombre.trim()
            : null,

        destinatario_telefono:
          this.tipoEntrega === 'regalo'
            ? this.destinatarioTelefono.trim()
            : null,

        calle_numero:
          this.tipoEntrega === 'recoger'
            ? null
            : this.calleNumero.trim(),

        colonia:
          this.tipoEntrega === 'recoger'
            ? null
            : this.colonia.trim(),

        codigo_postal:
          this.tipoEntrega === 'recoger'
            ? null
            : this.codigoPostal.trim(),

        ciudad:
          this.tipoEntrega === 'recoger'
            ? null
            : this.ciudad.trim(),

        referencias:
          this.tipoEntrega === 'recoger'
            ? null
            : this.referencias.trim() || null,

        mensaje_regalo:
          this.tipoEntrega === 'regalo'
            ? this.mensajeRegalo.trim() || null
            : null
      },

      pago: {
        metodo: this.metodoPago,
        ultimos4
      }
    };

    this.cliente.pedido(pedido).subscribe({
      next: r => {
        this.confirmado.set(
          r.pedido
        );

        this.carrito.limpiar();
        this.cargando.set(false);

        this.toast.fire({
          icon: 'success',
          title: '¡Pedido confirmado correctamente!'
        });
      },

      error: (
        e: HttpErrorResponse
      ) => {
        this.cargando.set(false);

        this.toast.fire({
          icon: 'error',
          title:
            (
              e.status === 401 ||
              e.status === 403 ||
              e.status === 422
            )
              ? 'Tu sesión de cliente venció o no tiene permiso. Inicia sesión nuevamente.'
              : (
                e.error?.message ||
                'No pudimos confirmar el pedido.'
              )
        });
      }
    });
  }

  moneda(n: number): string {
    return new Intl.NumberFormat(
      'es-MX',
      {
        style: 'currency',
        currency: 'MXN'
      }
    ).format(n);
  }

  private validarFormulario(): string {
    if (!this.aceptarSimulacion) {
      return 'Confirma que comprendes que este pedido forma parte de una simulación académica.';
    }

    if (
      this.tipoEntrega === 'domicilio' ||
      this.tipoEntrega === 'regalo'
    ) {
      if (
        !this.calleNumero.trim() ||
        !this.colonia.trim() ||
        !this.codigoPostal.trim() ||
        !this.ciudad.trim()
      ) {
        return 'Completa los datos de entrega.';
      }

      if (
        !/^\d{5}$/.test(
          this.codigoPostal.trim()
        )
      ) {
        return 'El código postal debe contener 5 dígitos.';
      }
    }

    if (
      this.tipoEntrega === 'regalo'
    ) {
      if (
        !this.destinatarioNombre.trim() ||
        !this.destinatarioTelefono.trim()
      ) {
        return 'Completa los datos de la persona que recibirá el regalo.';
      }
    }

    if (this.metodoPago === 'tarjeta') {
      const tarjeta =
        this.numeroTarjeta
          .replace(/\D/g, '');

      if (
        !/^\d{16}$/.test(tarjeta)
      ) {
        return 'La tarjeta simulada debe contener 16 dígitos.';
      }

      if (
        this.titularTarjeta
          .trim()
          .length < 3
      ) {
        return 'Escribe el nombre del titular de la tarjeta simulada.';
      }

      if (
        !/^(0[1-9]|1[0-2])\/\d{2}$/
          .test(this.expiracion)
      ) {
        return 'La fecha de vencimiento debe tener formato MM/AA.';
      }

      if (
        !/^\d{3,4}$/.test(
          this.cvv
        )
      ) {
        return 'El CVV debe tener 3 o 4 dígitos.';
      }
    }

    return '';
  }
}