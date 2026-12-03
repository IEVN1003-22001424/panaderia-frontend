import { CommonModule } from '@angular/common';
import Swal from 'sweetalert2';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { VentasService } from '../../core/services/ventas.service';
import { PedidosWebAdminService } from '../../core/services/pedidos-web-admin.service';
import { DevolucionesService } from '../../core/services/devoluciones.service';
import { ReembolsosService } from '../../core/services/reembolsos.service';
import { ReembolsoDetalle, ReembolsoResumen } from '../../core/models/reembolso.model';
import { DevolucionDetalle, DevolucionResumen, DestinoDevolucion, SolicitudDevolucion } from '../../core/models/devolucion.model';
import { ProductoPOS, RenglonCarrito, VentaDetalle, VentaRegistradaResponse, VentaResumen } from '../../core/models/venta.model';

@Component({
  selector: 'app-punto-venta',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './punto-venta.html'
})
export class PuntoVenta implements OnInit {
  private toast = Swal.mixin({
    toast: true,
    position: 'top-end',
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

  private readonly api = inject(VentasService);
  private readonly pedidosWebApi = inject(PedidosWebAdminService);
  readonly pedidoPorCompletar = signal<VentaResumen | null>(null);
  readonly completandoPedido = signal(false);
  readonly avisoPedido = signal('');
  readonly errorPedido = signal('');
  private readonly devolucionesApi = inject(DevolucionesService);
  private readonly reembolsosApi = inject(ReembolsosService);
  readonly reembolsos = signal<ReembolsoResumen[]>([]);
  readonly totalReembolsos = signal(0);
  readonly paginaReembolsos = signal(1);
  readonly paginasReembolsos = signal(0);
  readonly cargandoReembolsos = signal(false);
  readonly errorReembolsos = signal('');
  readonly avisoReembolso = signal('');
  filtroReembolsos = '';
  private filtroReembolsosAplicado = '';
  readonly reembolsoDetalle = signal<ReembolsoDetalle | null>(null);
  readonly cargandoReembolsoDetalle = signal(false);
  readonly errorReembolsoDetalle = signal('');
  readonly reembolsoParaEntregar = signal<ReembolsoDetalle | null>(null);
  readonly preparandoEntrega = signal(false);
  readonly entregandoReembolso = signal(false);
  readonly errorEntrega = signal('');
  referenciaReembolso = '';
  observacionesReembolso = '';
  confirmacionFisica = false;
  readonly esAdministrador = signal(false);
  readonly devoluciones = signal<DevolucionResumen[]>([]);
  readonly totalDevoluciones = signal(0);
  readonly paginaDevoluciones = signal(1);
  readonly paginasDevoluciones = signal(0);
  readonly cargandoDevoluciones = signal(false);
  readonly errorDevoluciones = signal('');
  readonly avisoDevolucion = signal('');
  filtroDevoluciones = '';
  filtroDevolucionesAplicado = '';
  readonly devolucionDetalle = signal<DevolucionDetalle | null>(null);
  readonly cargandoDevolucionDetalle = signal(false);
  readonly errorDevolucionDetalle = signal('');
  readonly ventaParaDevolucion = signal<VentaDetalle | null>(null);
  readonly preparandoDevolucion = signal(false);
  readonly enviandoDevolucion = signal(false);
  readonly errorSolicitud = signal('');
  readonly confirmarSolicitud = signal(false);
  readonly lineasDevolucion = signal<Array<{venta_detalle_id:number; producto:string; vendidas:number; precio:number; cantidad:number; destino:DestinoDevolucion}>>([]);
  motivoDevolucion = '';
  readonly confirmarResolucion = signal<{id:number; accion:'aprobar'|'rechazar'} | null>(null);
  readonly resolviendoDevolucion = signal(false);
  readonly productos = signal<ProductoPOS[]>([]);
  readonly carrito = signal<RenglonCarrito[]>([]);
  readonly busqueda = signal('');
  readonly cargando = signal(false);
  readonly errorCatalogo = signal('');
  readonly errorCobro = signal('');
  readonly cobrando = signal(false);
  readonly confirmando = signal(false);
  readonly ticket = signal<VentaRegistradaResponse['venta'] | null>(null);
  readonly efectivo = signal('');
  readonly historial = signal<VentaResumen[]>([]);
  readonly totalVentas = signal(0);
  readonly pagina = signal(1);
  readonly totalPaginas = signal(0);
  readonly cargandoHistorial = signal(false);
  readonly errorHistorial = signal('');
  readonly detalle = signal<VentaDetalle | null>(null);
  readonly cargandoDetalle = signal(false);
  readonly errorDetalle = signal('');
  filtroEstado = '';
  filtroCanal = '';
  private filtroEstadoAplicado = '';
  private filtroCanalAplicado = '';

  readonly disponibles = computed(() => this.productos().filter(p => p.activo && p.disponible > 0 &&
    `${p.clave} ${p.nombre}`.toLowerCase().includes(this.busqueda().trim().toLowerCase())));
  readonly totalCentavos = computed(() => this.carrito().reduce((s, r) => s + Math.round(r.producto.precio * 100) * r.cantidad, 0));
  readonly total = computed(() => this.totalCentavos() / 100);
  readonly piezas = computed(() => this.carrito().reduce((s, r) => s + r.cantidad, 0));
  readonly efectivoCentavos = computed(() => this.parseEfectivo(this.efectivo()));
  readonly cambio = computed(() => Math.max(0, ((this.efectivoCentavos() ?? 0) - this.totalCentavos()) / 100));
  readonly puedeCobrar = computed(() => this.carrito().length > 0 && this.efectivoCentavos() !== null &&
    (this.efectivoCentavos() ?? -1) >= this.totalCentavos() && !this.cobrando());

  ngOnInit(): void {
    this.cargarProductos(); this.cargarHistorial(); this.cargarDevoluciones();
    this.devolucionesApi.miSesion().subscribe({
      next: r => {
        const roles = r.usuario?.roles ?? [];
        const admin = roles.some(x => (typeof x === 'string' ? x : x.nombre).toLowerCase() === 'administrador');
        this.esAdministrador.set(admin);
        if (admin) this.cargarReembolsos(1);
      },
      error: () => this.esAdministrador.set(false)
    });
  }
  // Respaldo integrado: no requiere archivos adicionales ni consultas externas.
  readonly imagenRespaldo = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450">' +
    '<rect width="600" height="450" fill="#F2EFE6"/>' +
    '<circle cx="300" cy="195" r="78" fill="#C8A06A" opacity="0.36"/>' +
    '<path d="M215 230q5-88 85-88t85 88z" fill="#C8A06A" stroke="#5A3E2B" stroke-width="8"/>' +
    '<path d="M245 190l20 35m35-52v52m35-35l-20 35" stroke="#5A3E2B" stroke-width="8" stroke-linecap="round"/>' +
    '<text x="300" y="345" text-anchor="middle" font-size="26" font-family="sans-serif" fill="#5A3E2B">Sin fotografía</text>' +
    '</svg>'
  );
  private normalizarImagen(valor: unknown): string | null {
    if (typeof valor !== 'string') return null;
    const url = valor.trim();
    if (!url) return null;
    // Acepta enlaces externos seguros y rutas locales de Angular.
    return /^(https?:\/\/|\/images\/)/i.test(url) ? url : null;
  }
  imagenFallida(evento: Event): void {
    const img = evento.target;
    if (!(img instanceof HTMLImageElement)) return;
    img.onerror = null; // El respaldo no genera un bucle de errores.
    img.src = this.imagenRespaldo;
  }
  moneda(value: number): string { return new Intl.NumberFormat('es-MX', {style:'currency',currency:'MXN'}).format(value); }
  fecha(value: string | null): string { return value ? new Date(value).toLocaleString('es-MX') : '—'; }
  private parseEfectivo(raw: string): number | null {
    if (!/^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/.test(raw.trim())) return null;
    const cents = Math.round(Number(raw.trim()) * 100);
    return Number.isSafeInteger(cents) ? cents : null;
  }
  private mensaje(err: HttpErrorResponse, fallback: string): string {
    if (err.status === 0) return 'No se pudo conectar con Flask en el puerto 5000.';
    if (err.status === 401) return 'La sesión ha caducado. Inicia sesión nuevamente.';
    if (err.status === 403) return 'Tu usuario no tiene permisos para operar el Punto de Venta.';
    return (err.error as {message?:string} | null)?.message || fallback;
  }
  private extraer(raw: unknown, claves: string[]): Record<string, unknown>[] {
    if (Array.isArray(raw)) return raw as Record<string, unknown>[];
    if (!raw || typeof raw !== 'object') throw new Error('Respuesta del servidor no reconocida.');
    const obj = raw as Record<string, unknown>;
    for (const key of claves) if (Array.isArray(obj[key])) return obj[key] as Record<string, unknown>[];
    throw new Error('La respuesta no contiene una lista reconocida.');
  }
  cargarProductos(): void {
    if (this.cargando() || this.cobrando()) return;
    this.cargando.set(true); this.errorCatalogo.set('');
    forkJoin({catalogo:this.api.productos(), inventario:this.api.inventario()}).subscribe({
      next: ({catalogo, inventario}) => {
        try {
          const lista = this.extraer(catalogo, ['productos', 'data']);
          const saldos = this.extraer(inventario, ['productos', 'inventarios', 'inventario']);
          const stock = new Map<number, {existencia:number;reservado:number;disponible:number}>();
          for (const s of saldos) {
            const id = Number(s['producto_id'] ?? s['id']);
            const existencia = Number(s['existencia'] ?? 0);
            const reservado = Number(s['reservado'] ?? 0);
            stock.set(id, {existencia, reservado, disponible:Number(s['disponible'] ?? existencia-reservado)});
          }
          this.productos.set(lista.map(p => {
            const id = Number(p['id'] ?? p['producto_id']);
            const saldo = stock.get(id);
            return {
              producto_id:id, clave:String(p['clave'] ?? ''), nombre:String(p['nombre'] ?? ''),
              precio:Number(p['precio'] ?? 0), activo:p['activo'] !== false && p['activo'] !== 0,
              imagen_url: this.normalizarImagen(p['imagen_url']),
              existencia:saldo?.existencia ?? 0, reservado:saldo?.reservado ?? 0, disponible:saldo?.disponible ?? 0
            };
          }).filter(p => Number.isInteger(p.producto_id) && p.producto_id > 0 && Number.isFinite(p.precio)));
          // Conserva el carrito, pero no permite cantidades superiores a los saldos actuales.
          const actuales = this.productos();
          this.carrito.update(rows => rows.flatMap(row => {
            const p = actuales.find(x => x.producto_id === row.producto.producto_id);
            return p && p.activo && p.disponible >= row.cantidad && p.precio === row.producto.precio
              ? [{...row, producto:p}] : [];
          }));
        } catch (err) { this.toast.fire({ icon: 'error', title: err instanceof Error ? err.message : 'Formato inesperado.' }); }
        this.cargando.set(false);
      },
      error: err => { this.cargando.set(false); this.toast.fire({ icon: 'error', title: this.mensaje(err,'No se cargaron los productos.') }); }
    });
  }
  agregar(p:ProductoPOS): void {
    if (this.cobrando() || this.confirmando() || p.disponible < 1) return;
    this.ticket.set(null);
    const actual = this.carrito().find(r => r.producto.producto_id === p.producto_id)?.cantidad ?? 0;
    if (actual >= Math.floor(p.disponible)) return;
    this.carrito.update(rows => actual
      ? rows.map(r => r.producto.producto_id === p.producto_id ? {...r,cantidad:r.cantidad+1}:r)
      : [...rows,{producto:p,cantidad:1}]);
  }
  modificar(id:number, delta:number):void {
    if (this.cobrando() || this.confirmando()) return;
    this.carrito.update(rows => rows.flatMap(r => {
      if (r.producto.producto_id !== id) return [r];
      const cantidad = r.cantidad+delta;
      return cantidad <= 0 ? [] : cantidad > Math.floor(r.producto.disponible) ? [r] : [{...r,cantidad}];
    }));
  }
  quitar(id:number):void { if (!this.cobrando() && !this.confirmando()) this.carrito.update(rows => rows.filter(r => r.producto.producto_id !== id)); }
  limpiar():void { if (!this.cobrando() && !this.confirmando()) {this.carrito.set([]);this.efectivo.set('');this.errorCobro.set('');} }
  revisar():void {
    this.errorCobro.set('');
    if (!this.puedeCobrar()) { this.toast.fire({ icon: 'warning', title: 'Revisa el carrito y el efectivo recibido.' }); return; }
    this.confirmando.set(true);
  }
  cancelarConfirmacion():void { if (!this.cobrando()) this.confirmando.set(false); }
  confirmar():void {
    if (!this.confirmando() || !this.puedeCobrar()) return;
    this.cobrando.set(true); this.errorCobro.set('');
    const payload = this.carrito().map(r => ({producto_id:r.producto.producto_id,cantidad:r.cantidad}));
    this.api.registrar(payload, this.efectivo().trim()).subscribe({
      next: resp => {
        this.cobrando.set(false); this.confirmando.set(false); this.ticket.set(resp.venta);
        this.toast.fire({ icon: 'success', title: 'Venta registrada correctamente.' });
        this.carrito.set([]); this.efectivo.set(''); this.cargarProductos(); this.cargarHistorial(1);
      },
      error: (err:HttpErrorResponse) => {
        this.cobrando.set(false); this.confirmando.set(false);
        this.toast.fire({ icon: 'error', title: this.mensaje(err, 'No se pudo confirmar la venta. Si hubo un problema de conexión, revisa el historial antes de repetir el cobro.') });
        this.cargarProductos(); this.cargarHistorial(1);
      }
    });
  }
  aplicarFiltro():void { this.filtroEstadoAplicado=this.filtroEstado; this.filtroCanalAplicado=this.filtroCanal; this.cargarHistorial(1); }
  cargarHistorial(pagina = this.pagina()):void {
    if (this.cargandoHistorial()) return;
    this.cargandoHistorial.set(true); this.errorHistorial.set('');
    this.api.historial(pagina, this.filtroEstadoAplicado, this.filtroCanalAplicado).subscribe({
      next: resp => {this.historial.set(resp.ventas);this.totalVentas.set(resp.total);this.pagina.set(resp.pagina);this.totalPaginas.set(resp.total_paginas);this.cargandoHistorial.set(false);},
      error: (err:HttpErrorResponse) => {this.cargandoHistorial.set(false);this.toast.fire({ icon: 'error', title: this.mensaje(err,'No se pudo consultar el historial.') });}
    });
  }
  abrirDetalle(id:number):void {
    if (this.cargandoDetalle()) return;
    this.detalle.set(null);this.errorDetalle.set('');this.cargandoDetalle.set(true);
    this.api.detalle(id).subscribe({
      next: resp => {this.detalle.set(resp.venta);this.cargandoDetalle.set(false);},
      error: (err:HttpErrorResponse) => {this.cargandoDetalle.set(false);this.toast.fire({ icon: 'error', title: this.mensaje(err,'No se pudo recuperar el detalle.') });}
    });
  }
  cerrarDetalle():void { if (!this.cargandoDetalle()) {this.detalle.set(null);this.errorDetalle.set('');} }


  abrirCompletarPedido(venta: VentaResumen): void {
    if (venta.canal !== 'web' || venta.estado !== 'pendiente' || this.completandoPedido()) return;
    this.errorPedido.set('');
    this.pedidoPorCompletar.set(venta);
  }
  cancelarCompletarPedido(): void {
    if (this.completandoPedido()) return;
    this.pedidoPorCompletar.set(null);
    this.errorPedido.set('');
  }
  completarPedido(): void {
    const venta = this.pedidoPorCompletar();
    if (!venta || venta.canal !== 'web' || venta.estado !== 'pendiente' || this.completandoPedido()) return;
    this.completandoPedido.set(true);
    this.errorPedido.set('');
    this.pedidosWebApi.completar(venta.id).subscribe({
      next: r => {
        this.completandoPedido.set(false);
        this.pedidoPorCompletar.set(null);
        this.detalle.set(null);
        this.toast.fire({ icon: 'success', title: `Pedido ${r.pedido.folio} completado correctamente. No se generó ningún cobro adicional.` });
        this.cargarHistorial(this.pagina());
      },
      error: (e: HttpErrorResponse) => {
        this.completandoPedido.set(false);
        this.toast.fire({ icon: 'error', title: this.mensaje(e, 'No se pudo completar el pedido. Actualiza el historial antes de reintentar.') });
        this.cargarHistorial(this.pagina());
      }
    });
  }

  cargarDevoluciones(pagina = this.paginaDevoluciones()): void {
    if (this.cargandoDevoluciones()) return;
    this.cargandoDevoluciones.set(true);
    this.errorDevoluciones.set('');
    this.devolucionesApi.listado(pagina, this.filtroDevolucionesAplicado).subscribe({
      next: r => {
        this.devoluciones.set(r.devoluciones);
        this.totalDevoluciones.set(r.total);
        this.paginaDevoluciones.set(r.pagina);
        this.paginasDevoluciones.set(r.total_paginas);
        this.cargandoDevoluciones.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.toast.fire({ icon: 'error', title: this.mensaje(e, 'No se pudo consultar las devoluciones.') });
        this.cargandoDevoluciones.set(false);
      }
    });
  }
  aplicarFiltroDevolucion(): void {
    this.filtroDevolucionesAplicado = this.filtroDevoluciones;
    this.cargarDevoluciones(1);
  }
  abrirDevolucion(id: number): void {
    if (this.cargandoDevolucionDetalle()) return;
    this.devolucionDetalle.set(null);
    this.errorDevolucionDetalle.set('');
    this.cargandoDevolucionDetalle.set(true);
    this.devolucionesApi.detalle(id).subscribe({
      next: r => { this.devolucionDetalle.set(r.devolucion); this.cargandoDevolucionDetalle.set(false); },
      error: (e: HttpErrorResponse) => {
        this.toast.fire({ icon: 'error', title: this.mensaje(e, 'No se pudo cargar el detalle.') });
        this.cargandoDevolucionDetalle.set(false);
      }
    });
  }
  cerrarDevolucion(): void {
    if (!this.cargandoDevolucionDetalle()) {
      this.devolucionDetalle.set(null); this.errorDevolucionDetalle.set('');
    }
  }
  abrirSolicitud(ventaId: number): void {
    if (this.preparandoDevolucion() || this.enviandoDevolucion()) return;
    this.errorSolicitud.set(''); this.avisoDevolucion.set('');
    this.ventaParaDevolucion.set(null); this.preparandoDevolucion.set(true);
    this.api.detalle(ventaId).subscribe({
      next: r => {
        if (r.venta.estado !== 'confirmada') {
          this.toast.fire({ icon: 'warning', title: 'Solo puedes solicitar devoluciones de ventas confirmadas.' });
          this.preparandoDevolucion.set(false); return;
        }
        this.ventaParaDevolucion.set(r.venta);
        this.lineasDevolucion.set(r.venta.detalles.map(d => ({
          venta_detalle_id:d.id, producto:d.producto, vendidas:d.cantidad,
          precio:d.precio_unitario, cantidad:0, destino:'merma' as DestinoDevolucion
        })));
        this.motivoDevolucion = '';
        this.preparandoDevolucion.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.toast.fire({ icon: 'error', title: this.mensaje(e, 'No se pudo preparar la solicitud.') });
        this.preparandoDevolucion.set(false);
      }
    });
  }
  cambiarCantidadLinea(id:number, raw:string | number): void {
    const v = Number(raw);
    const valor = raw === '' || raw === null || !Number.isFinite(v) ? 0 : v;
    this.lineasDevolucion.update(rows => rows.map(r => r.venta_detalle_id === id ? {...r, cantidad:valor} : r));
  }
  cambiarDestinoLinea(id:number, destino:DestinoDevolucion): void {
    this.lineasDevolucion.update(rows => rows.map(r => r.venta_detalle_id === id ? {...r, destino} : r));
  }
  readonly totalSolicitado = computed(() =>
    this.lineasDevolucion().reduce((acc,r) => acc + Math.round(r.precio*100) * r.cantidad, 0) / 100
  );
  readonly solicitudValida = computed(() => {
    const rows=this.lineasDevolucion();
    return rows.some(r => r.cantidad > 0) && rows.every(r =>
      Number.isInteger(r.cantidad) && r.cantidad >= 0 && r.cantidad <= r.vendidas
    );
  });
  revisarDevolucion():void {
    this.errorSolicitud.set('');
    if (!this.solicitudValida() || this.motivoDevolucion.trim().length < 10 || this.motivoDevolucion.trim().length > 2000) {
      this.toast.fire({ icon: 'warning', title: 'Selecciona cantidades enteras válidas y escribe un motivo de entre 10 y 2000 caracteres.' });
      return;
    }
    this.confirmarSolicitud.set(true);
  }
  enviarSolicitud():void {
    const venta=this.ventaParaDevolucion();
    if (!venta || !this.confirmarSolicitud() || this.enviandoDevolucion() || !this.solicitudValida()) return;
    const datos:SolicitudDevolucion={
      venta_id:venta.id, motivo:this.motivoDevolucion.trim(),
      detalles:this.lineasDevolucion().filter(x=>x.cantidad>0).map(x=>({
        venta_detalle_id:x.venta_detalle_id, cantidad:x.cantidad, destino:x.destino
      }))
    };
    this.enviandoDevolucion.set(true);
    this.devolucionesApi.solicitar(datos).subscribe({
      next:r=>{
        this.enviandoDevolucion.set(false); this.confirmarSolicitud.set(false);
        this.ventaParaDevolucion.set(null);
        this.toast.fire({ icon: 'success', title: `Solicitud #${r.devolucion.id} creada en estado pendiente. No modifica inventario ni realiza reembolsos.` });
        this.cargarDevoluciones(1);
      },
      error:(e:HttpErrorResponse)=>{
        this.enviandoDevolucion.set(false); this.confirmarSolicitud.set(false);
        this.toast.fire({ icon: 'error', title: this.mensaje(e,'No se pudo registrar. Si hubo un fallo de red, verifica el historial ANTES de reintentar.') });
        this.cargarDevoluciones(1);
      }
    });
  }
  cerrarSolicitud():void {
    if (!this.enviandoDevolucion()) {
      this.ventaParaDevolucion.set(null); this.confirmarSolicitud.set(false);
      this.errorSolicitud.set('');
    }
  }
  pedirResolucion(id:number, accion:'aprobar'|'rechazar'):void {
    if (!this.esAdministrador() || this.resolviendoDevolucion()) return;
    this.confirmarResolucion.set({id,accion});
  }
  ejecutarResolucion():void {
    const actual=this.confirmarResolucion();
    if (!this.esAdministrador() || !actual || this.resolviendoDevolucion()) return;
    this.resolviendoDevolucion.set(true);
    const req=actual.accion==='aprobar' ? this.devolucionesApi.aprobar(actual.id) : this.devolucionesApi.rechazar(actual.id);
    req.subscribe({
      next:r=>{
        this.resolviendoDevolucion.set(false); this.confirmarResolucion.set(null);
        this.toast.fire({ icon: 'success', title: `Devolución #${actual.id}: ${r.devolucion.estado}. Esto NO significa que se haya efectuado un reembolso.` });
        this.devolucionDetalle.set(null);
        this.cargarDevoluciones(1); this.cargarProductos();
        if (this.esAdministrador()) this.cargarReembolsos(1);
      },
      error:(e:HttpErrorResponse)=>{
        this.resolviendoDevolucion.set(false); this.confirmarResolucion.set(null);
        this.toast.fire({ icon: 'error', title: this.mensaje(e,'No se pudo resolver la devolución. Consulta el historial antes de repetir.') });
        this.cargarDevoluciones(1);
      }
    });
  }

  cargarReembolsos(pagina = this.paginaReembolsos()): void {
    if (!this.esAdministrador() || this.cargandoReembolsos()) return;
    this.cargandoReembolsos.set(true);
    this.errorReembolsos.set('');
    this.reembolsosApi.listado(pagina, this.filtroReembolsosAplicado).subscribe({
      next: r => {
        this.reembolsos.set(r.reembolsos);
        this.totalReembolsos.set(r.total);
        this.paginaReembolsos.set(r.pagina);
        this.paginasReembolsos.set(r.total_paginas);
        this.cargandoReembolsos.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.cargandoReembolsos.set(false);
        this.toast.fire({ icon: 'error', title: this.mensaje(e, 'No se pudo consultar el historial de reembolsos.') });
      }
    });
  }
  aplicarFiltroReembolsos(): void {
    this.filtroReembolsosAplicado = this.filtroReembolsos;
    this.cargarReembolsos(1);
  }
  abrirReembolso(id: number): void {
    if (!this.esAdministrador() || this.cargandoReembolsoDetalle()) return;
    this.reembolsoDetalle.set(null);
    this.errorReembolsoDetalle.set('');
    this.cargandoReembolsoDetalle.set(true);
    this.reembolsosApi.detalle(id).subscribe({
      next: r => {
        this.reembolsoDetalle.set(r.reembolso);
        this.cargandoReembolsoDetalle.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.cargandoReembolsoDetalle.set(false);
        this.toast.fire({ icon: 'error', title: this.mensaje(e, 'No se pudo cargar el detalle del reembolso.') });
      }
    });
  }
  cerrarReembolso(): void {
    if (this.cargandoReembolsoDetalle()) return;
    this.reembolsoDetalle.set(null);
    this.errorReembolsoDetalle.set('');
  }
  prepararEntrega(id: number): void {
    if (!this.esAdministrador() || this.preparandoEntrega() || this.entregandoReembolso()) return;
    this.preparandoEntrega.set(true);
    this.errorEntrega.set('');
    this.avisoReembolso.set('');
    this.confirmacionFisica = false;
    this.referenciaReembolso = '';
    this.observacionesReembolso = '';
    // Recuperar el detalle actualizado antes de permitir la confirmación.
    this.reembolsosApi.detalle(id).subscribe({
      next: r => {
        this.preparandoEntrega.set(false);
        if (r.reembolso.estado !== 'pendiente' || r.reembolso.estado_devolucion !== 'aprobada') {
          this.toast.fire({ icon: 'warning', title: 'La devolución ya no admite entrega. Actualiza el historial.' });
          this.cargarReembolsos(1);
          return;
        }
        this.reembolsoParaEntregar.set(r.reembolso);
      },
      error: (e: HttpErrorResponse) => {
        this.preparandoEntrega.set(false);
        this.toast.fire({ icon: 'error', title: this.mensaje(e, 'No se pudo comprobar el estado del reembolso.') });
      }
    });
  }
  cerrarEntrega(): void {
    if (this.entregandoReembolso()) return;
    this.reembolsoParaEntregar.set(null);
    this.errorEntrega.set('');
    this.confirmacionFisica = false;
  }
  confirmarEntrega(): void {
    const seleccionado = this.reembolsoParaEntregar();
    if (!this.esAdministrador() || !seleccionado || this.entregandoReembolso()) return;
    this.errorEntrega.set('');
    if (!this.confirmacionFisica) {
      this.toast.fire({ icon: 'warning', title: 'Debes indicar expresamente que el dinero ya fue entregado en efectivo.' });
      return;
    }
    if (this.referenciaReembolso.trim().length > 150 || this.observacionesReembolso.trim().length > 2000) {
      this.toast.fire({ icon: 'warning', title: 'La referencia permite máximo 150 caracteres y las observaciones 2000.' });
      return;
    }
    this.entregandoReembolso.set(true);
    this.reembolsosApi.registrarEntregaEfectivo(
      seleccionado.id, this.referenciaReembolso.trim(), this.observacionesReembolso.trim()
    ).subscribe({
      next: r => {
        this.entregandoReembolso.set(false);
        this.reembolsoParaEntregar.set(null);
        this.confirmacionFisica = false;
        this.reembolsoDetalle.set(null);
        this.toast.fire({ icon: 'success', title: `Reembolso #${r.reembolso.id} registrado como entregado en efectivo por ${this.moneda(r.reembolso.monto)}.` });
        this.cargarReembolsos(1);
      },
      error: (e: HttpErrorResponse) => {
        this.entregandoReembolso.set(false);
        this.toast.fire({ icon: 'error', title: this.mensaje(e, 'No se pudo confirmar la entrega. Comprueba el historial antes de reintentar para evitar duplicidades.') });
        this.cargarReembolsos(1);
      }
    });
  }

}
