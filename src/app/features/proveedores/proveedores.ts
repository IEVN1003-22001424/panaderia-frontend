
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import Swal from 'sweetalert2';

import { ProveedoresService } from '../../core/services/proveedores.service';
import { NuevoProveedor, Proveedor } from '../../core/models/proveedor.model';

type EstadoFiltro = 'todos' | 'activos' | 'inactivos';

@Component({
  selector: 'app-proveedores',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './proveedores.html',
})
export class Proveedores implements OnInit {

  private readonly proveedoresService = inject(ProveedoresService);

  readonly proveedores = signal<Proveedor[]>([]);
  readonly cargando = signal(false);
  readonly guardando = signal(false);

  readonly error = signal('');
  readonly errorModal = signal('');
  readonly exito = signal('');

  private toast = Swal.mixin({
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

  readonly mostrarFormulario = signal(false);
  readonly confirmarProveedor = signal(false);

  readonly proveedorEditando = signal<number | null>(null);
  readonly proveedorSeleccionado = signal<Proveedor | null>(null);

  readonly total = signal(0);
  readonly totalActivos = signal(0);
  readonly totalInactivos = signal(0);

  busqueda = '';
  filtroEstado: EstadoFiltro = 'todos';

  formulario: NuevoProveedor = this.formularioVacio();

  readonly fechaActual = new Date();

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {

    if (this.cargando()) return;

    this.cargando.set(true);
    this.error.set('');

    this.proveedoresService.listar(
      this.filtroEstado,
      this.busqueda.trim()
    ).subscribe({

      next: respuesta => {

        this.proveedores.set(respuesta.proveedores || []);
        this.total.set(respuesta.total ?? 0);
        this.totalActivos.set(respuesta.total_activos ?? 0);
        this.totalInactivos.set(respuesta.total_inactivos ?? 0);

        this.cargando.set(false);
      },

      error: (err: HttpErrorResponse) => {

        this.cargando.set(false);

        this.toast.fire({
          icon: 'error',
          title: this.mensajeError(
            err,
            'No se pudo consultar el catálogo de proveedores.'
          )
        });
      },
    });
  }

  aplicarFiltros(): void {
    this.cargar();
  }

  limpiarFiltros(): void {

    this.busqueda = '';
    this.filtroEstado = 'todos';

    this.cargar();
  }

  abrirFormulario(): void {

    this.formulario = this.formularioVacio();

    this.proveedorEditando.set(null);
    this.errorModal.set('');
    this.exito.set('');
    this.confirmarProveedor.set(false);
    this.mostrarFormulario.set(true);
  }

  abrirEdicion(proveedor: Proveedor): void {

    this.formulario = {
      nombre: proveedor.nombre,
      contacto: proveedor.contacto ?? '',
      telefono: proveedor.telefono ?? '',
      correo: proveedor.correo ?? '',
      direccion: proveedor.direccion ?? ''
    };

    this.proveedorEditando.set(proveedor.id);
    this.errorModal.set('');
    this.exito.set('');
    this.confirmarProveedor.set(false);
    this.mostrarFormulario.set(true);
  }

  cerrarFormulario(): void {

    if (this.guardando()) return;

    this.confirmarProveedor.set(false);
    this.mostrarFormulario.set(false);
    this.proveedorEditando.set(null);
    this.errorModal.set('');
  }

  guardar(): void {

    if (this.guardando()) return;

    this.errorModal.set('');

    const datos: NuevoProveedor = {
      nombre: this.formulario.nombre.trim(),
      contacto: this.formulario.contacto.trim(),
      telefono: this.formulario.telefono.trim(),
      correo: this.formulario.correo.trim(),
      direccion: this.formulario.direccion.trim(),
    };

    const validacion = this.validar(datos);

    if (validacion) {
      this.toast.fire({
        icon: 'warning',
        title: validacion
      });
      return;
    }

    if (!this.confirmarProveedor()) {

      this.confirmarProveedor.set(true);
      return;
    }

    this.confirmarProveedor.set(false);
    this.guardando.set(true);
    this.exito.set('');

    const id = this.proveedorEditando();

    const peticion = id !== null
      ? this.proveedoresService.editar(id, datos)
      : this.proveedoresService.crear(datos);

    peticion.subscribe({

      next: respuesta => {

        this.guardando.set(false);
        this.mostrarFormulario.set(false);
        this.proveedorEditando.set(null);
        this.formulario = this.formularioVacio();

        this.toast.fire({
          icon: 'success',
          title: respuesta.message || 'Proveedor guardado correctamente.'
        });

        this.cargar();
      },

      error: (err: HttpErrorResponse) => {

        this.guardando.set(false);

        this.toast.fire({
          icon: 'error',
          title: this.mensajeError(
            err,
            'No se pudo guardar el proveedor.'
          )
        });
      },
    });
  }

  cancelarConfirmacionProveedor(): void {

    this.confirmarProveedor.set(false);
  }

  confirmarCambioEstado(proveedor: Proveedor): void {

    this.errorModal.set('');
    this.exito.set('');

    this.proveedorSeleccionado.set(proveedor);
  }

  cerrarConfirmacion(): void {

    if (this.guardando()) return;

    this.proveedorSeleccionado.set(null);
    this.errorModal.set('');
  }

  cambiarEstado(): void {

    const proveedor = this.proveedorSeleccionado();

    if (!proveedor || this.guardando()) return;

    this.guardando.set(true);
    this.errorModal.set('');

    const peticion = proveedor.activo
      ? this.proveedoresService.eliminar(proveedor.id)
      : this.proveedoresService.reactivar(proveedor.id);

    peticion.subscribe({

      next: respuesta => {

        this.guardando.set(false);
        this.proveedorSeleccionado.set(null);

        this.toast.fire({
          icon: 'success',
          title: respuesta.message
        });

        this.cargar();
      },

      error: (err: HttpErrorResponse) => {

        this.guardando.set(false);

        this.toast.fire({
          icon: 'error',
          title: this.mensajeError(
            err,
            'No se pudo cambiar el estado del proveedor.'
          )
        });
      }
    });
  }

  private validar(datos: NuevoProveedor): string {

    if (!datos.nombre)
      return 'El nombre del proveedor es obligatorio.';

    if (datos.nombre.length > 150)
      return 'El nombre no puede superar 150 caracteres.';

    if (datos.contacto.length > 150)
      return 'El contacto no puede superar 150 caracteres.';

    if (datos.telefono.length > 30)
      return 'El teléfono no puede superar 30 caracteres.';

    if (datos.correo.length > 150)
      return 'El correo no puede superar 150 caracteres.';

    if (datos.direccion.length > 2000)
      return 'La dirección no puede superar 2000 caracteres.';

    if (
      datos.correo &&
      !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(datos.correo)
    ) {
      return 'El correo no tiene un formato válido.';
    }

    if (
      datos.telefono &&
      (
        !/^[0-9+\-().\s]+$/.test(datos.telefono) ||
        (datos.telefono.match(/\d/g) || []).length < 7
      )
    ) {
      return 'El teléfono debe tener al menos 7 dígitos y caracteres válidos.';
    }

    return '';
  }

  private formularioVacio(): NuevoProveedor {

    return {
      nombre: '',
      contacto: '',
      telefono: '',
      correo: '',
      direccion: ''
    };
  }

  private mensajeError(
    err: HttpErrorResponse,
    predeterminado: string
  ): string {

    if (err.status === 0)
      return 'No se pudo conectar con Flask.';

    if (err.status === 401)
      return 'La sesión expiró. Inicia sesión nuevamente.';

    if (err.status === 403)
      return 'Tu usuario no tiene permisos para gestionar proveedores.';

    const mensaje = err.error?.message;

    return typeof mensaje === 'string' && mensaje.trim()
      ? mensaje
      : predeterminado;
  }
}
