import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { InventariosService } from '../../core/services/inventarios.service';
import { InventarioProducto, MovimientoProducto } from '../../core/models/inventario-producto.model';

type TipoMovimiento = '' | 'entrada' | 'salida' | 'ajuste';

@Component({
  selector: 'app-inventarios',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './inventarios.html'
})
export class Inventarios implements OnInit {
  private readonly api = inject(InventariosService);

  readonly productos = signal<InventarioProducto[]>([]);
  readonly cargandoProductos = signal(false);
  readonly errorProductos = signal('');
  readonly productosConsultados = signal(false);
  readonly filtroTexto = signal('');
  readonly filtroDisponibilidad = signal<'todos' | 'disponibles' | 'agotados'>('todos');
  readonly actualizacion = signal<Date | null>(null);

  readonly movimientos = signal<MovimientoProducto[]>([]);
  readonly cargandoMovimientos = signal(false);
  readonly errorMovimientos = signal('');
  readonly totalMovimientos = signal(0);
  readonly pagina = signal(1);
  readonly totalPaginas = signal(0);
  readonly limite = 10;
  tipoSeleccionado: TipoMovimiento = '';
  productoSeleccionado = '';
  filtroTipoAplicado: TipoMovimiento = '';
  filtroProductoAplicado: number | null = null;

  // Diálogo de ajuste por conteo físico. Nunca modifica inventario sin confirmación.
  readonly productoAjuste = signal<InventarioProducto | null>(null);
  readonly guardandoAjuste = signal(false);
  readonly errorAjuste = signal('');
  readonly exitoAjuste = signal('');
  readonly pasoConfirmacion = signal(false);
  readonly nuevaExistenciaTexto = signal('');
  readonly motivoAjuste = signal('');

  readonly nuevaExistenciaValida = computed(() => {
    const texto = this.nuevaExistenciaTexto().trim();
    return /^(0|[1-9]\d*)$/.test(texto) &&
      Number.isSafeInteger(Number(texto)) && Number(texto) <= 9999999999;
  });

  readonly diferenciaAjuste = computed(() => {
    const producto = this.productoAjuste();
    if (!producto || !this.nuevaExistenciaValida()) return null;
    return Number(this.nuevaExistenciaTexto()) - producto.existencia;
  });

  numeroConteo(): number { return Number(this.nuevaExistenciaTexto()); }

  get formularioAjusteValido(): boolean {
    const producto = this.productoAjuste();
    const diferencia = this.diferenciaAjuste();
    if (!producto || !producto.activo || !Number.isSafeInteger(producto.existencia)) return false;
    if (diferencia === null || diferencia === 0) return false;
    if (Number(this.nuevaExistenciaTexto()) < producto.reservado) return false;
    return this.motivoAjuste().trim().length >= 10 && this.motivoAjuste().trim().length <= 500;
  }

  abrirAjuste(producto: InventarioProducto): void {
    if (this.guardandoAjuste() || !producto.activo || !Number.isSafeInteger(producto.existencia)) return;
    this.productoAjuste.set(producto);
    this.nuevaExistenciaTexto.set(String(producto.existencia));
    this.motivoAjuste.set('');
    this.pasoConfirmacion.set(false);
    this.errorAjuste.set('');
    this.exitoAjuste.set('');
  }

  cerrarAjuste(): void {
    if (this.guardandoAjuste()) return;
    this.productoAjuste.set(null);
    this.pasoConfirmacion.set(false);
    this.errorAjuste.set('');
  }

  revisarAjuste(): void {
    this.errorAjuste.set('');
    if (!this.formularioAjusteValido) {
      this.errorAjuste.set('Revisa el conteo, las reservas y el motivo (entre 10 y 500 caracteres).');
      return;
    }
    this.pasoConfirmacion.set(true);
  }

  confirmarAjuste(): void {
    const producto = this.productoAjuste();
    if (!this.pasoConfirmacion() || !this.formularioAjusteValido || !producto || this.guardandoAjuste()) return;
    this.guardandoAjuste.set(true);
    this.errorAjuste.set('');
    this.api.ajustarProducto(producto.producto_id, {
      saldo_esperado: producto.existencia,
      nueva_existencia: Number(this.nuevaExistenciaTexto()),
      motivo: this.motivoAjuste().trim()
    }).subscribe({
      next: respuesta => {
        this.guardandoAjuste.set(false);
        this.productoAjuste.set(null);
        this.pasoConfirmacion.set(false);
        this.exitoAjuste.set(`Ajuste #${respuesta.ajuste.movimiento_id} guardado correctamente para ${respuesta.ajuste.producto}.`);
        this.cargarProductos();
        this.cargarMovimientos(1);
      },
      error: (err: HttpErrorResponse) => {
        this.guardandoAjuste.set(false);
        this.pasoConfirmacion.set(false);
        this.errorAjuste.set(this.mensaje(err, 'No se pudo guardar el ajuste. Actualiza existencias antes de reintentar.'));
      }
    });
  }

  readonly productosFiltrados = computed(() => {
    const texto = this.filtroTexto().trim().toLocaleLowerCase('es');
    const estado = this.filtroDisponibilidad();
    return this.productos().filter(p => {
      const coincide = !texto || `${p.clave} ${p.nombre} ${p.unidad}`.toLocaleLowerCase('es').includes(texto);
      const existencia = estado === 'todos' ||
        (estado === 'disponibles' && p.disponible > 0) ||
        (estado === 'agotados' && p.disponible <= 0);
      return coincide && existencia;
    });
  });
  readonly totalProductos = computed(() => this.productos().length);
  readonly disponibles = computed(() => this.productos().filter(p => p.disponible > 0).length);
  readonly agotados = computed(() => this.productos().filter(p => p.disponible <= 0).length);

  ngOnInit(): void {
    this.cargarProductos();
    this.cargarMovimientos(1);
  }

  private mensaje(err: HttpErrorResponse, fallback: string): string {
    if (err.status === 401) return 'Sesión expirada o no disponible. Inicia sesión nuevamente.';
    if (err.status === 403) return 'No tienes permisos para consultar este inventario.';
    if (err.status === 0) return 'No es posible conectar con Flask en el puerto 5000.';
    const body = err.error as { message?: string } | null;
    return body?.message || fallback;
  }

  // El endpoint creado en pasos previos puede entregar un arreglo directo,
  // o una envoltura {productos:[]} / {inventarios:[]}.
  private normalizarProductos(respuesta: unknown): InventarioProducto[] {
    if (respuesta === null || typeof respuesta !== 'object') return [];
    const obj = respuesta as Record<string, unknown>;
    const contenido = Array.isArray(respuesta) ? respuesta :
      (Array.isArray(obj['productos']) ? obj['productos'] :
      (Array.isArray(obj['inventarios']) ? obj['inventarios'] :
      (Array.isArray(obj['inventario']) ? obj['inventario'] : null)));
    if (!contenido) throw new Error('El endpoint de productos respondió con un formato no reconocido.');
    return contenido.map((registro: unknown) => {
      const p = (registro ?? {}) as Record<string, unknown>;
      const existencia = Number(p['existencia'] ?? 0);
      const reservado = Number(p['reservado'] ?? 0);
      const id = Number(p['producto_id'] ?? p['id'] ?? 0);
      return {
        producto_id: id,
        clave: String(p['clave'] ?? p['producto_clave'] ?? ''),
        nombre: String(p['nombre'] ?? p['producto'] ?? `Producto #${id}`),
        unidad: String(p['unidad'] ?? 'pieza'),
        existencia,
        reservado,
        disponible: Number(p['disponible'] ?? existencia - reservado),
        activo: p['activo'] !== false && p['activo'] !== 0
      };
    }).filter(item => item.producto_id > 0);
  }

  cargarProductos(): void {
    if (this.cargandoProductos()) return;
    this.cargandoProductos.set(true);
    this.errorProductos.set('');
    this.api.obtenerProductos().subscribe({
      next: (data) => {
        try {
          this.productos.set(this.normalizarProductos(data));
          this.productosConsultados.set(true);
          this.actualizacion.set(new Date());
        } catch (err) {
          this.productos.set([]);
          this.errorProductos.set(err instanceof Error ? err.message : 'Respuesta del catálogo no reconocida.');
        } finally {
          this.cargandoProductos.set(false);
        }
      },
      error: (err: HttpErrorResponse) => {
        this.cargandoProductos.set(false);
        this.errorProductos.set(this.mensaje(err, 'No se pudieron consultar los productos.'));
      }
    });
  }

  aplicarFiltrosMovimientos(): void {
    this.filtroTipoAplicado = this.tipoSeleccionado;
    this.filtroProductoAplicado = this.productoSeleccionado ? Number(this.productoSeleccionado) : null;
    this.cargarMovimientos(1);
  }

  limpiarFiltrosMovimientos(): void {
    this.tipoSeleccionado = '';
    this.productoSeleccionado = '';
    this.filtroTipoAplicado = '';
    this.filtroProductoAplicado = null;
    this.cargarMovimientos(1);
  }

  cargarMovimientos(pagina: number): void {
    if (this.cargandoMovimientos() || pagina < 1) return;
    this.cargandoMovimientos.set(true);
    this.errorMovimientos.set('');
    this.api.obtenerMovimientos({
      pagina,
      limite: this.limite,
      tipo: this.filtroTipoAplicado,
      producto_id: this.filtroProductoAplicado
    }).subscribe({
      next: data => {
        this.movimientos.set(data.movimientos ?? []);
        this.totalMovimientos.set(data.total ?? 0);
        this.totalPaginas.set(data.total_paginas ?? 0);
        this.pagina.set(data.pagina ?? pagina);
        this.cargandoMovimientos.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.cargandoMovimientos.set(false);
        this.errorMovimientos.set(this.mensaje(err, 'No se pudieron consultar los movimientos.'));
      }
    });
  }

  actualizarTodo(): void {
    this.cargarProductos();
    this.cargarMovimientos(this.pagina());
  }

  importeNumero(numero: number): string {
    return new Intl.NumberFormat('es-MX', { maximumFractionDigits: 4 }).format(numero);
  }

  tipoEtiqueta(tipo: string): string {
    return tipo === 'entrada' ? 'Entrada' : tipo === 'salida' ? 'Salida' : 'Ajuste';
  }
}
