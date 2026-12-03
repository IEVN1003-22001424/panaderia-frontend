import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ComprasService } from '../../core/services/compras.service';
import { RecepcionesService } from '../../core/services/recepciones.service';
import { RecepcionResumen, RecepcionDetalle, PendienteCompraLinea, ConfirmarRecepcionRequest } from '../../core/models/recepcion.model';
import { OrdenCompraDetalle, OrdenCompraResumen, NuevaOrdenCompraRequest } from '../../core/models/compra.model';
import { ProveedoresService } from '../../core/services/proveedores.service';
import { Proveedor } from '../../core/models/proveedor.model';
import { MateriasPrimasService } from '../../core/services/materias-primas';
import { MateriaPrima } from '../../core/models/materia-prima.model';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-compras',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './compras.html',
})
export class Compras implements OnInit {
  private readonly comprasService = inject(ComprasService);
  private readonly recepcionesService = inject(RecepcionesService);
  private readonly proveedoresService = inject(ProveedoresService);
  private readonly materiasPrimasService = inject(MateriasPrimasService);

  private readonly toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 4500,
    timerProgressBar: true,
    width: '450px',
    padding: '18px'
  });

  private mostrarError(mensaje: string): void {
    this.toast.fire({ icon: 'error', title: mensaje });
  }

  private mostrarExito(mensaje: string): void {
    this.toast.fire({ icon: 'success', title: mensaje });
  }

  readonly proveedores = signal<Proveedor[]>([]);
  readonly insumos = signal<MateriaPrima[]>([]);
  readonly creandoOrden = signal(false);
  readonly cargandoCatalogos = signal(false);
  readonly modalNuevaOrden = signal(false);
  readonly confirmarOrden = signal(false);
  readonly confirmarEnvio = signal(false);
  readonly confirmarRecepcion = signal(false);
  readonly errorCreacion = signal('');
  readonly exitoCreacion = signal('');
  proveedorSeleccionado = 0;
  observacionesOrden = '';
  renglones: { insumo_id: number; cantidad: string; precio: string }[] = [];


  readonly ordenes = signal<OrdenCompraResumen[]>([]);
  readonly cargando = signal(false);
  readonly error = signal('');
  readonly cargandoDetalle = signal(false);
  readonly errorDetalle = signal('');
  readonly detalleSeleccionado = signal<OrdenCompraDetalle | null>(null);
  readonly modalAbierto = signal(false);
  readonly total = signal(0);
  readonly pagina = signal(1);
  readonly totalPaginas = signal(0);
  readonly limite = 10;

  filtroEstado = '';
  filtroAplicado = '';

  ngOnInit(): void { this.cargar(1); this.cargarRecepciones(1); }

  cargar(pagina = this.pagina()): void {
    if (this.cargando()) return;
    this.cargando.set(true);
    this.error.set('');

    this.comprasService.listar(pagina, this.limite, this.filtroAplicado).subscribe({
      next: (respuesta) => {
        this.ordenes.set(respuesta.ordenes ?? []);
        this.total.set(respuesta.total ?? 0);
        this.pagina.set(respuesta.pagina ?? pagina);
        this.totalPaginas.set(respuesta.total_paginas ?? 0);
        this.cargando.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.cargando.set(false);
        this.mostrarError(this.mensajeError(err, 'No se pudo consultar el historial de compras.'));
      },
    });
  }

  aplicarFiltro(): void {
    this.filtroAplicado = this.filtroEstado;
    this.cargar(1);
  }

  limpiarFiltro(): void {
    this.filtroEstado = '';
    this.filtroAplicado = '';
    this.cargar(1);
  }

  anterior(): void {
    if (this.pagina() > 1 && !this.cargando()) this.cargar(this.pagina() - 1);
  }

  siguiente(): void {
    if (this.pagina() < this.totalPaginas() && !this.cargando()) this.cargar(this.pagina() + 1);
  }

  abrirNuevaOrden(): void {
    this.errorCreacion.set('');
    this.exitoCreacion.set('');
    this.proveedorSeleccionado = 0;
    this.observacionesOrden = '';
    this.renglones = [{ insumo_id: 0, cantidad: '', precio: '' }];
    this.confirmarOrden.set(false);
    this.modalNuevaOrden.set(true);
    this.cargarCatalogos();
  }

  cerrarNuevaOrden(): void {
    if (this.creandoOrden()) return;
    this.modalNuevaOrden.set(false);
    this.confirmarOrden.set(false);
    this.errorCreacion.set('');
  }

  cargarCatalogos(): void {
    this.cargandoCatalogos.set(true);
    this.errorCreacion.set('');
    let pendientes = 2;
    const terminar = () => { pendientes--; if (pendientes === 0) this.cargandoCatalogos.set(false); };
    this.proveedoresService.listar('activos').subscribe({
      next: r => { this.proveedores.set((r.proveedores ?? []).filter(p => p.activo)); terminar(); },
      error: e => { this.mostrarError(this.mensajeError(e, 'No se pudieron consultar los proveedores.')); terminar(); },
    });
    this.materiasPrimasService.obtenerCatalogo().subscribe({
      next: r => { this.insumos.set((r.materias_primas ?? []).filter(i => i.activo)); terminar(); },
      error: e => { this.mostrarError(this.mensajeError(e, 'No se pudieron consultar las materias primas.')); terminar(); },
    });
  }

  agregarRenglon(): void {
    if (this.renglones.length >= 100) return;
    this.renglones.push({ insumo_id: 0, cantidad: '', precio: '' });
  }

  quitarRenglon(indice: number): void {
    if (this.renglones.length > 1) this.renglones.splice(indice, 1);
  }

  insumoPorId(id: number): MateriaPrima | undefined {
    return this.insumos().find(i => i.id === Number(id));
  }

  seleccionarInsumo(indice: number): void {
    const renglon = this.renglones[indice];
    const insumo = this.insumoPorId(renglon.insumo_id);
    renglon.precio = insumo ? String(insumo.costo_referencia) : '';
  }

  private numeroValido(valor: string, puedeSerCero: boolean): boolean {
    const v = valor.trim();
    if (!/^(?:\d+)(?:\.\d{1,4})?$/.test(v)) return false;
    const n = Number(v);
    return Number.isFinite(n) && n <= 9999999999.9999 && (puedeSerCero ? n >= 0 : n > 0);
  }

  subtotalRenglon(renglon: { cantidad: string; precio: string }): number {
    if (!this.numeroValido(renglon.cantidad, false) || !this.numeroValido(renglon.precio, true)) return 0;
    return Math.round((Number(renglon.cantidad) * Number(renglon.precio) + Number.EPSILON) * 100) / 100;
  }

  totalPropuesto(): number {
    return this.renglones.reduce((s, r) => s + this.subtotalRenglon(r), 0);
  }

  registrarOrden(): void {
    if (this.creandoOrden() || this.cargandoCatalogos()) return;
    this.errorCreacion.set('');
    if (!this.proveedores().some(p => p.id === Number(this.proveedorSeleccionado))) {
      this.mostrarError('Selecciona un proveedor activo.'); return;
    }
    if (this.renglones.length === 0 || this.renglones.length > 100) {
      this.mostrarError('La orden debe contener entre 1 y 100 ingredientes.'); return;
    }
    const usados = new Set<number>();
    for (let i = 0; i < this.renglones.length; i++) {
      const r = this.renglones[i];
      const id = Number(r.insumo_id);
      if (!this.insumoPorId(id)) { this.mostrarError(`Selecciona un ingrediente válido en la fila ${i + 1}.`); return; }
      if (usados.has(id)) { this.mostrarError('No repitas un mismo ingrediente en la orden.'); return; }
      usados.add(id);
      if (!this.numeroValido(r.cantidad, false)) { this.mostrarError(`Cantidad inválida en la fila ${i + 1}. Usa hasta 4 decimales.`); return; }
      if (!this.numeroValido(r.precio, true)) { this.mostrarError(`Precio inválido en la fila ${i + 1}. Usa hasta 4 decimales.`); return; }
    }
    if (this.observacionesOrden.length > 2000) { this.mostrarError('Las observaciones no pueden superar 2000 caracteres.'); return; }
    if (this.totalPropuesto() > 999999999999.99) { this.mostrarError('El importe total es demasiado grande.'); return; }
    if (!this.confirmarOrden()) { this.confirmarOrden.set(true); return; }
    this.confirmarOrden.set(false);
    const datos: NuevaOrdenCompraRequest = {
      proveedor_id: Number(this.proveedorSeleccionado),
      observaciones: this.observacionesOrden.trim(),
      detalles: this.renglones.map(r => ({ insumo_id: Number(r.insumo_id), cantidad_solicitada: r.cantidad.trim(), precio_unitario: r.precio.trim() })),
    };
    this.creandoOrden.set(true);
    this.comprasService.crear(datos).subscribe({
      next: respuesta => {
        this.creandoOrden.set(false);
        this.modalNuevaOrden.set(false);
        this.mostrarExito(`Orden #${respuesta.compra.id} creada correctamente en estado borrador. No se modificó el inventario.`);
        this.filtroEstado = '';
        this.filtroAplicado = '';
        this.cargar(1);
      },
      error: (err: HttpErrorResponse) => {
        this.creandoOrden.set(false);
        this.mostrarError(this.mensajeError(err, 'No se pudo registrar la orden. Verifica el historial antes de reintentar.'));
      },
    });
  }

  abrirDetalle(compraId: number): void {
    if (this.cargandoDetalle()) return;
    this.modalAbierto.set(true);
    this.detalleSeleccionado.set(null);
    this.errorDetalle.set('');
    this.cargandoDetalle.set(true);

    this.comprasService.detalle(compraId).subscribe({
      next: (respuesta) => {
        this.detalleSeleccionado.set(respuesta.compra);
        this.cargandoDetalle.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.mostrarError(this.mensajeError(err, 'No se pudo consultar el detalle de la orden.'));
        this.cargandoDetalle.set(false);
      },
    });
  }

  cerrarDetalle(): void {
    if (this.cargandoDetalle()) return;
    this.modalAbierto.set(false);
    this.detalleSeleccionado.set(null);
    this.errorDetalle.set('');
  }

  fecha(valor: string | null): string {
    if (!valor) return 'Sin fecha';
    const fecha = new Date(valor);
    return Number.isNaN(fecha.getTime()) ? valor : fecha.toLocaleString('es-MX');
  }

  moneda(valor: number): string {
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(valor);
  }

  estadoTexto(estado: string): string {
    const nombres: Record<string, string> = {
      borrador: 'Borrador', pendiente: 'Pendiente', parcial: 'Parcial',
      recibida: 'Recibida', cancelada: 'Cancelada',
    };
    return nombres[estado] ?? estado;
  }

  private mensajeError(err: HttpErrorResponse, predeterminado: string): string {
    if (err.status === 401) return 'La sesión expiró o no tienes una sesión válida. Inicia sesión nuevamente.';
    if (err.status === 403) return 'Tu usuario no tiene permiso para consultar las compras.';
    if (err.status === 0) return 'No fue posible conectar con Flask. Comprueba que esté iniciado.';
    return typeof err.error?.message === 'string' ? err.error.message : predeterminado;
  }

  // Paso 23: historial de recepciones, sin operaciones de escritura.
  readonly recepciones = signal<RecepcionResumen[]>([]);
  readonly cargandoRecepciones = signal(false);
  readonly errorRecepciones = signal('');
  readonly paginaRecepciones = signal(1);
  readonly totalRecepciones = signal(0);
  readonly paginasRecepciones = signal(0);
  readonly limiteRecepciones = 10;

  // Paso 24: formulario seguro para enviar una orden y recibir sus renglones pendientes.
  readonly modalRegistrarRecepcion = signal(false);
  readonly cargandoPendientes = signal(false);
  readonly guardandoRecepcion = signal(false);
  readonly enviandoOrden = signal(false);
  readonly errorRegistrarRecepcion = signal('');
  readonly exitoRecepcion = signal('');
  readonly ordenRecepcion = signal<{ id: number; estado: string; proveedor: string } | null>(null);
  readonly renglonesPendientes = signal<PendienteCompraLinea[]>([]);
  cantidadesRecepcion: Record<number, string> = {};
  costosRecepcion: Record<number, string> = {};
  observacionesRecepcion = '';

  abrirRegistrarRecepcion(orden: OrdenCompraResumen): void {
    if (this.guardandoRecepcion() || this.enviandoOrden()) return;
    this.errorRegistrarRecepcion.set('');
    this.exitoRecepcion.set('');
    this.ordenRecepcion.set({ id: orden.id, estado: orden.estado, proveedor: orden.proveedor });
    this.renglonesPendientes.set([]);
    this.cantidadesRecepcion = {};
    this.costosRecepcion = {};
    this.observacionesRecepcion = '';
    this.confirmarEnvio.set(false);
    this.confirmarRecepcion.set(false);
    this.modalRegistrarRecepcion.set(true);
    this.cargarPendientes(orden.id);
  }

  cargarPendientes(id: number): void {
    if (this.cargandoPendientes()) return;
    this.cargandoPendientes.set(true);
    this.errorRegistrarRecepcion.set('');
    this.recepcionesService.pendientes(id).subscribe({
      next: respuesta => {
        const orden = respuesta.compra;
        this.ordenRecepcion.set({ id: orden.id, estado: orden.estado, proveedor: orden.proveedor });
        this.renglonesPendientes.set(orden.lineas ?? []);
        const cantidades: Record<number, string> = {};
        const costos: Record<number, string> = {};
        for (const linea of orden.lineas ?? []) {
          cantidades[linea.compra_detalle_id] = '';
          costos[linea.compra_detalle_id] = String(linea.precio_unitario);
        }
        this.cantidadesRecepcion = cantidades;
        this.costosRecepcion = costos;
        this.cargandoPendientes.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.cargandoPendientes.set(false);
        this.mostrarError(this.mensajeError(err, 'No se pudieron consultar las cantidades pendientes.'));
      }
    });
  }

  cerrarRegistrarRecepcion(): void {
    if (this.guardandoRecepcion() || this.enviandoOrden()) return;
    this.modalRegistrarRecepcion.set(false);
    this.confirmarEnvio.set(false);
    this.confirmarRecepcion.set(false);
    this.ordenRecepcion.set(null);
    this.renglonesPendientes.set([]);
  }

  enviarOrdenRecepcion(): void {
    const orden = this.ordenRecepcion();
    if (!orden || orden.estado !== 'borrador' || this.enviandoOrden()) return;
    if (!this.confirmarEnvio()) { this.confirmarEnvio.set(true); return; }
    this.confirmarEnvio.set(false);
    this.errorRegistrarRecepcion.set('');
    this.enviandoOrden.set(true);
    this.recepcionesService.enviarOrden(orden.id).subscribe({
      next: () => {
        this.enviandoOrden.set(false);
        this.cargarPendientes(orden.id);
        this.cargar(this.pagina());
      },
      error: (err: HttpErrorResponse) => {
        this.enviandoOrden.set(false);
        this.mostrarError(this.mensajeError(err, 'No se pudo enviar la orden. Revisa su estado antes de reintentar.'));
      }
    });
  }

  totalRecepcionPropuesto(): number {
    return this.renglonesPendientes().reduce((total, linea) => {
      const cantidad = Number(this.cantidadesRecepcion[linea.compra_detalle_id] || 0);
      const costo = Number(this.costosRecepcion[linea.compra_detalle_id] || 0);
      return total + (Number.isFinite(cantidad * costo) ? cantidad * costo : 0);
    }, 0);
  }

  registrarRecepcion(): void {
    const orden = this.ordenRecepcion();
    if (!orden || this.guardandoRecepcion() || this.cargandoPendientes()) return;
    this.errorRegistrarRecepcion.set('');
    if (!['pendiente', 'parcial'].includes(orden.estado)) {
      this.mostrarError('La orden debe estar pendiente o parcialmente recibida.');
      return;
    }
    if (this.observacionesRecepcion.length > 2000) {
      this.mostrarError('Las observaciones superan los 2000 caracteres.');
      return;
    }
    const detalles: ConfirmarRecepcionRequest['detalles'] = [];
    for (const linea of this.renglonesPendientes()) {
      const id = linea.compra_detalle_id;
      const cantidadTexto = (this.cantidadesRecepcion[id] ?? '').trim();
      if (cantidadTexto === '' || /^0+(?:\.0{1,4})?$/.test(cantidadTexto)) continue;
      if (!this.numeroValido(cantidadTexto, false) || Number(cantidadTexto) > linea.cantidad_pendiente + 0.00000001) {
        this.mostrarError(`Cantidad incorrecta para ${linea.insumo}. Máximo pendiente: ${linea.cantidad_pendiente} ${linea.unidad}.`);
        return;
      }
      const costoTexto = (this.costosRecepcion[id] ?? '').trim();
      if (!this.numeroValido(costoTexto, true)) {
        this.mostrarError(`Costo real inválido para ${linea.insumo}.`);
        return;
      }
      detalles.push({ compra_detalle_id: id, cantidad_recibida: cantidadTexto, costo_unitario_real: costoTexto });
    }
    if (!detalles.length) {
      this.mostrarError('Registra al menos una cantidad positiva para recibir.');
      return;
    }
    if (!this.confirmarRecepcion()) { this.confirmarRecepcion.set(true); return; }
    this.confirmarRecepcion.set(false);
    this.guardandoRecepcion.set(true);
    this.recepcionesService.confirmarCompra(orden.id, {
      observaciones: this.observacionesRecepcion.trim(), detalles
    }).subscribe({
      next: r => {
        this.guardandoRecepcion.set(false);
        this.modalRegistrarRecepcion.set(false);
        this.ordenRecepcion.set(null);
        this.mostrarExito(`Recepción #${r.recepcion.id} confirmada. Orden #${orden.id}: ${this.estadoTexto(r.recepcion.estado_compra)}. Se actualizaron existencias y movimientos.`);
        this.cargar(this.pagina());
        // Volver a la primera página para que aparezca la recepción más reciente.
        this.estadoRecepcionAplicado = '';
        this.compraRecepcionAplicada = undefined;
        this.filtroEstadoRecepcion = '';
        this.filtroCompraRecepcion = '';
        this.cargarRecepciones(1);
      },
      error: (err: HttpErrorResponse) => {
        this.guardandoRecepcion.set(false);
        this.mostrarError(this.mensajeError(err, 'No fue posible confirmar la recepción. Antes de reintentar, revisa el historial para evitar duplicados.'));
      }
    });
  }

  filtroEstadoRecepcion = '';
  filtroCompraRecepcion = '';
  private estadoRecepcionAplicado = '';
  private compraRecepcionAplicada?: number;

  readonly modalRecepcionAbierto = signal(false);
  readonly cargandoDetalleRecepcion = signal(false);
  readonly errorDetalleRecepcion = signal('');
  readonly recepcionSeleccionada = signal<RecepcionDetalle | null>(null);

  cargarRecepciones(pagina = this.paginaRecepciones()): void {
    if (this.cargandoRecepciones()) return;
    this.cargandoRecepciones.set(true);
    this.errorRecepciones.set('');
    this.recepcionesService.listar(
      pagina, this.limiteRecepciones,
      this.estadoRecepcionAplicado, this.compraRecepcionAplicada
    ).subscribe({
      next: r => {
        this.recepciones.set(r.recepciones ?? []);
        this.totalRecepciones.set(r.total ?? 0);
        this.paginaRecepciones.set(r.pagina ?? pagina);
        this.paginasRecepciones.set(r.total_paginas ?? 0);
        this.cargandoRecepciones.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.mostrarError(this.mensajeError(err, 'No se pudo consultar el historial de recepciones.'));
        this.cargandoRecepciones.set(false);
      }
    });
  }

  aplicarFiltrosRecepcion(): void {
    const id = this.filtroCompraRecepcion.trim();
    if (id && (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id)))) {
      this.mostrarError('El número de orden debe ser un entero positivo.');
      return;
    }
    this.compraRecepcionAplicada = id ? Number(id) : undefined;
    this.estadoRecepcionAplicado = this.filtroEstadoRecepcion;
    this.cargarRecepciones(1);
  }

  limpiarFiltrosRecepcion(): void {
    this.filtroCompraRecepcion = '';
    this.filtroEstadoRecepcion = '';
    this.compraRecepcionAplicada = undefined;
    this.estadoRecepcionAplicado = '';
    this.cargarRecepciones(1);
  }

  anteriorRecepciones(): void {
    if (this.paginaRecepciones() > 1 && !this.cargandoRecepciones()) {
      this.cargarRecepciones(this.paginaRecepciones() - 1);
    }
  }

  siguienteRecepciones(): void {
    if (this.paginaRecepciones() < this.paginasRecepciones() && !this.cargandoRecepciones()) {
      this.cargarRecepciones(this.paginaRecepciones() + 1);
    }
  }

  abrirDetalleRecepcion(id: number): void {
    if (this.cargandoDetalleRecepcion()) return;
    this.modalRecepcionAbierto.set(true);
    this.recepcionSeleccionada.set(null);
    this.errorDetalleRecepcion.set('');
    this.cargandoDetalleRecepcion.set(true);
    this.recepcionesService.detalle(id).subscribe({
      next: r => {
        this.recepcionSeleccionada.set(r.recepcion);
        this.cargandoDetalleRecepcion.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.mostrarError(this.mensajeError(err, 'No se pudo consultar el detalle de recepción.'));
        this.cargandoDetalleRecepcion.set(false);
      }
    });
  }

  cerrarDetalleRecepcion(): void {
    if (this.cargandoDetalleRecepcion()) return;
    this.modalRecepcionAbierto.set(false);
    this.recepcionSeleccionada.set(null);
    this.errorDetalleRecepcion.set('');
  }

  cancelarConfirmacionOrden(): void { this.confirmarOrden.set(false); }
  cancelarConfirmacionEnvio(): void { this.confirmarEnvio.set(false); }
  cancelarConfirmacionRecepcion(): void { this.confirmarRecepcion.set(false); }

  estadoRecepcionTexto(estado: string): string {
    const nombres: Record<string, string> = {
      borrador: 'Borrador', confirmada: 'Confirmada', cancelada: 'Cancelada'
    };
    return nombres[estado] ?? estado;
  }
}
