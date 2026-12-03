import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ProductosService } from '../../core/services/productos.service';
import {
  NuevoProducto,
  ProductoAdmin
} from '../../core/models/productos.model';

@Component({
  selector: 'app-productos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './productos.html'
})
export class Productos implements OnInit {

  private readonly servicio = inject(ProductosService);

  readonly productos = signal<ProductoAdmin[]>([]);
  readonly cargando = signal(false);
  readonly guardando = signal(false);

  readonly error = signal('');
  readonly aviso = signal('');
  readonly errorModal = signal('');

  readonly formularioAbierto = signal(false);
  readonly productoEditando = signal<number | null>(null);
  readonly productoSeleccionado = signal<ProductoAdmin | null>(null);

  readonly busqueda = signal('');
  readonly filtroEstado = signal('todos');

  readonly filtrados = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    const estado = this.filtroEstado();

    return this.productos().filter(p => {
      const coincideBusqueda =
        `${p.nombre} ${p.clave}`.toLowerCase().includes(q);

      const coincideEstado =
        estado === 'todos' ||
        (estado === 'activos' && p.activo) ||
        (estado === 'inactivos' && !p.activo);

      return coincideBusqueda && coincideEstado;
    });
  });

  readonly activos = computed(() =>
    this.productos().filter(p => p.activo).length
  );

  readonly inactivos = computed(() =>
    this.productos().filter(p => !p.activo).length
  );

  nuevo: NuevoProducto = this.vacio();

  readonly respaldo = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300">' +
    '<rect width="400" height="300" fill="#F2EFE6"/>' +
    '<text x="200" y="155" text-anchor="middle" fill="#5A3E2B" font-family="sans-serif" font-size="24">Sin fotografía</text></svg>'
  );

  ngOnInit(): void {
    this.cargar();
  }

  private lista(
    raw: unknown,
    claves: string[]
  ): Record<string, unknown>[] {

    if (Array.isArray(raw)) {
      return raw as Record<string, unknown>[];
    }

    if (raw && typeof raw === 'object') {
      const obj = raw as Record<string, unknown>;

      for (const key of claves) {
        if (Array.isArray(obj[key])) {
          return obj[key] as Record<string, unknown>[];
        }
      }
    }

    throw new Error('La API no devolvió una lista reconocida.');
  }

  cargar(): void {

    this.cargando.set(true);
    this.error.set('');

    this.servicio.catalogoEInventario().subscribe({

      next: ({ catalogo, inventario }) => {

        try {

          const saldos = new Map<number, Record<string, unknown>>();

          for (const item of this.lista(
            inventario,
            ['productos', 'inventarios', 'inventario']
          )) {
            saldos.set(
              Number(item['producto_id'] ?? item['id']),
              item
            );
          }

          const productos = this.lista(
            catalogo,
            ['productos', 'data']
          ).map(p => {

            const id = Number(p['id'] ?? p['producto_id']);
            const stock = saldos.get(id);

            const existencia = Number(stock?.['existencia'] ?? 0);
            const reservado = Number(stock?.['reservado'] ?? 0);

            return {
              id,
              clave: String(p['clave'] ?? ''),
              nombre: String(p['nombre'] ?? ''),
              descripcion: String(p['descripcion'] ?? ''),

              categoria_id: p['categoria_id'] == null
                ? null
                : Number(p['categoria_id']),

              precio: Number(p['precio'] ?? 0),
              unidad: String(p['unidad'] ?? 'pieza'),

              imagen_url: typeof p['imagen_url'] === 'string'
                ? p['imagen_url']
                : null,

              activo:
                p['activo'] !== false &&
                p['activo'] !== 0 &&
                p['activo'] !== '0',

              existencia,
              reservado,

              disponible: Number(
                stock?.['disponible'] ?? (existencia - reservado)
              )

            } as ProductoAdmin;

          }).filter(p =>
            Number.isInteger(p.id) &&
            Number.isFinite(p.precio)
          );

          this.productos.set(productos);

        } catch (e) {

          this.error.set(
            e instanceof Error
              ? e.message
              : 'No se pudieron leer los productos.'
          );

        }

        this.cargando.set(false);
      },

      error: (e: HttpErrorResponse) => {

        this.error.set(
          this.mensaje(e, 'No se pudieron cargar los productos.')
        );

        this.cargando.set(false);
      }
    });
  }

  abrir(): void {

    this.nuevo = this.vacio();

    this.productoEditando.set(null);
    this.errorModal.set('');
    this.aviso.set('');
    this.formularioAbierto.set(true);
  }

  abrirEdicion(producto: ProductoAdmin): void {

    this.productoEditando.set(producto.id);

    this.nuevo = {
      clave: producto.clave,
      nombre: producto.nombre,
      descripcion: producto.descripcion,
      categoria_id: producto.categoria_id,
      precio: producto.precio,
      unidad: producto.unidad,
      imagen_url: producto.imagen_url ?? ''
    };

    this.errorModal.set('');
    this.aviso.set('');
    this.formularioAbierto.set(true);
  }

  cerrar(): void {

    if (this.guardando()) return;

    this.formularioAbierto.set(false);
    this.productoEditando.set(null);
    this.errorModal.set('');
  }

  guardar(): void {

    if (this.guardando()) return;

    this.errorModal.set('');
    this.aviso.set('');

    const v = this.nuevo;

    if (
      !v.clave.trim() ||
      !v.nombre.trim() ||
      !Number.isFinite(Number(v.precio)) ||
      Number(v.precio) <= 0
    ) {
      this.errorModal.set(
        'Indica clave, nombre y un precio mayor a cero.'
      );
      return;
    }

    if (
      !Number.isInteger(Number(v.categoria_id)) ||
      Number(v.categoria_id) <= 0
    ) {
      this.errorModal.set('Indica un ID de categoría válido.');
      return;
    }

    const datos: NuevoProducto = {
      clave: v.clave.trim(),
      nombre: v.nombre.trim(),
      descripcion: v.descripcion.trim(),
      categoria_id: Number(v.categoria_id),
      precio: Number(v.precio),
      unidad: v.unidad.trim() || 'pieza',
      imagen_url: v.imagen_url.trim()
    };

    const id = this.productoEditando();

    this.guardando.set(true);

    const peticion = id !== null
      ? this.servicio.editar(id, datos)
      : this.servicio.crear(datos);

    peticion.subscribe({

      next: respuesta => {

        this.guardando.set(false);
        this.formularioAbierto.set(false);
        this.productoEditando.set(null);

        this.aviso.set(
          respuesta.message || 'Producto guardado correctamente.'
        );

        this.cargar();
      },

      error: (e: HttpErrorResponse) => {

        this.guardando.set(false);

        this.errorModal.set(
          this.mensaje(e, 'No fue posible guardar el producto.')
        );
      }
    });
  }

  confirmarCambioEstado(producto: ProductoAdmin): void {

    this.errorModal.set('');
    this.aviso.set('');
    this.productoSeleccionado.set(producto);
  }

  cerrarConfirmacion(): void {

    if (this.guardando()) return;

    this.productoSeleccionado.set(null);
    this.errorModal.set('');
  }

  cambiarEstado(): void {

    const producto = this.productoSeleccionado();

    if (!producto || this.guardando()) return;

    this.guardando.set(true);
    this.errorModal.set('');

    const peticion = producto.activo
      ? this.servicio.eliminar(producto.id)
      : this.servicio.reactivar(producto.id);

    peticion.subscribe({

      next: respuesta => {

        this.guardando.set(false);
        this.productoSeleccionado.set(null);

        this.aviso.set(respuesta.message);

        this.cargar();
      },

      error: (e: HttpErrorResponse) => {

        this.guardando.set(false);

        this.errorModal.set(
          this.mensaje(
            e,
            'No fue posible cambiar el estado del producto.'
          )
        );
      }
    });
  }

  imagenFallida(evento: Event): void {

    const img = evento.target;

    if (
      img instanceof HTMLImageElement &&
      img.src !== this.respaldo
    ) {
      img.src = this.respaldo;
    }
  }

  moneda(n: number): string {

    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(n);
  }

  private vacio(): NuevoProducto {

    return {
      clave: '',
      nombre: '',
      descripcion: '',
      categoria_id: null,
      precio: 1,
      unidad: 'pieza',
      imagen_url: ''
    };
  }

  private mensaje(
    e: HttpErrorResponse,
    fallback: string
  ): string {

    if (e.status === 0) {
      return 'No se pudo conectar con Flask.';
    }

    if (e.status === 401) {
      return 'La sesión caducó; inicia sesión de nuevo.';
    }

    if (e.status === 403) {
      return 'No tienes permisos para realizar esta operación.';
    }

    return (
      e.error as { message?: string } | null
    )?.message || fallback;
  }
}
