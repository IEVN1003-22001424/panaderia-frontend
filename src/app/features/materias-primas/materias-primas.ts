import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';

import { MateriasPrimasService } from '../../core/services/materias-primas';
import { MateriaPrima, MovimientoEntradaMateriaPrima, MovimientoInsumo, TipoMovimientoInsumo, AlertaAbastecimiento, ResumenAlertasAbastecimiento } from '../../core/models/materia-prima.model';

type FiltroExistencia = 'todos' | 'disponible' | 'agotado';
type FiltroEstado = 'todos' | 'activos' | 'inactivos';

@Component({
  selector: 'app-materias-primas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './materias-primas.html',
  styleUrl: './materias-primas.css'
})
export class MateriasPrimas implements OnInit {
  private readonly materiasPrimasService = inject(MateriasPrimasService);

  materiasPrimas = signal<MateriaPrima[]>([]);
  cargando = signal(false);
  error = signal('');
  consultaRealizada = signal(false);
  busqueda = signal('');
  filtroExistencia = signal<FiltroExistencia>('todos');
  filtroEstado = signal<FiltroEstado>('todos');
  ultimaActualizacion = signal<Date | null>(null);

  // Entrada manual: un único envío por confirmación.
  insumoEntrada = signal<MateriaPrima | null>(null);
  cantidadEntrada = '';
  observacionesEntrada = '';
  guardandoEntrada = signal(false);
  confirmandoEntrada = signal(false);
  errorEntrada = signal('');
  ultimoMovimiento = signal<MovimientoEntradaMateriaPrima | null>(null);

  cantidadEntradaValida(): boolean {
    // El valor se mantiene como texto hasta que Flask lo valida con Decimal.
    const valor = this.cantidadEntrada.trim();
    if (!/^(?:\d+)(?:\.\d{1,4})?$/.test(valor)) return false;
    const numero = Number(valor);
    return Number.isFinite(numero) && numero > 0 && numero <= 1000000;
  }

  total = computed(() => this.materiasPrimas().length);
  totalActivos = computed(() => this.materiasPrimas().filter(i => i.activo).length);
  sinExistencia = computed(() =>
    this.materiasPrimas().filter(i => i.activo && i.disponible <= 0).length
  );
  conExistencia = computed(() =>
    this.materiasPrimas().filter(i => i.activo && i.disponible > 0).length
  );

  filtradas = computed(() => {
    const termino = this.busqueda().trim().toLocaleLowerCase('es');
    const existencia = this.filtroExistencia();
    const estado = this.filtroEstado();

    return this.materiasPrimas().filter(item => {
      const coincideTexto = item.nombre.toLocaleLowerCase('es').includes(termino)
        || item.unidad_nombre.toLocaleLowerCase('es').includes(termino)
        || item.unidad.toLocaleLowerCase('es').includes(termino);
      const coincideEstado = estado === 'todos'
        || (estado === 'activos' && item.activo)
        || (estado === 'inactivos' && !item.activo);
      const coincideExistencia = existencia === 'todos'
        || (existencia === 'disponible' && item.disponible > 0)
        || (existencia === 'agotado' && item.disponible <= 0);
      return coincideTexto && coincideEstado && coincideExistencia;
    });
  });

  ngOnInit(): void {
    this.cargarCatalogo();
    this.cargarMovimientos();
    this.cargarAlertas();
  }

  cargarCatalogo(): void {
    if (this.cargando()) return;
    this.cargando.set(true);
    this.error.set('');

    this.materiasPrimasService.obtenerCatalogo()
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: respuesta => {
          this.materiasPrimas.set(respuesta.materias_primas ?? []);
          this.consultaRealizada.set(true);
          this.ultimaActualizacion.set(new Date());
        },
        error: err => {
          console.error('Error al consultar materias primas:', err);
          this.consultaRealizada.set(false);
          if (err.status === 401) {
            this.error.set('Tu sesión no es válida o expiró. Vuelve a iniciar sesión.');
          } else if (err.status === 403) {
            this.error.set('Tu usuario no tiene permisos para consultar materias primas.');
          } else {
            this.error.set('No fue posible consultar el catálogo. Verifica que Flask esté ejecutándose.');
          }
        }
      });
  }

  abrirEntrada(item: MateriaPrima): void {
    if (!item.activo || this.guardandoEntrada()) return;
    this.insumoEntrada.set(item);
    this.cantidadEntrada = '';
    this.observacionesEntrada = '';
    this.confirmandoEntrada.set(false);
    this.errorEntrada.set('');
    this.ultimoMovimiento.set(null);
  }

  cerrarEntrada(): void {
    if (this.guardandoEntrada()) return;
    this.insumoEntrada.set(null);
    this.confirmandoEntrada.set(false);
    this.errorEntrada.set('');
  }

  revisarEntrada(): void {
    this.errorEntrada.set('');
    if (!this.insumoEntrada()?.activo) {
      this.errorEntrada.set('Selecciona una materia prima activa.');
      return;
    }
    if (!this.cantidadEntradaValida()) {
      this.errorEntrada.set('Escribe una cantidad positiva de hasta 4 decimales (usa punto decimal).');
      return;
    }
    if (this.observacionesEntrada.length > 500) {
      this.errorEntrada.set('Las observaciones no pueden superar 500 caracteres.');
      return;
    }
    this.confirmandoEntrada.set(true);
  }

  registrarEntrada(): void {
    const item = this.insumoEntrada();
    if (!item || this.guardandoEntrada() || !this.confirmandoEntrada() || !this.cantidadEntradaValida()) return;
    this.guardandoEntrada.set(true);
    this.errorEntrada.set('');

    this.materiasPrimasService.registrarEntrada({
      insumo_id: item.id,
      cantidad: this.cantidadEntrada.trim(),
      observaciones: this.observacionesEntrada.trim()
    }).pipe(finalize(() => this.guardandoEntrada.set(false)))
      .subscribe({
        next: respuesta => {
          this.ultimoMovimiento.set(respuesta.movimiento);
          this.insumoEntrada.set(null);
          this.confirmandoEntrada.set(false);
          this.cargarCatalogo();
          this.cargarMovimientos();
          this.cargarAlertas();
        },
        error: err => {
          this.confirmandoEntrada.set(false);
          if (err.status === 401) {
            this.errorEntrada.set('Tu sesión expiró. Inicia sesión nuevamente.');
          } else if (err.status === 403) {
            this.errorEntrada.set('Tu usuario no tiene permiso para registrar entradas.');
          } else if (err.status === 404 || err.status === 409 || err.status === 400) {
            this.errorEntrada.set(err.error?.message || 'La entrada fue rechazada.');
          } else {
            this.errorEntrada.set('No se pudo confirmar el resultado. Revisa los movimientos en MySQL antes de reintentar para evitar duplicados.');
          }
        }
      });
  }

  limpiarFiltros(): void {
    this.busqueda.set('');
    this.filtroExistencia.set('todos');
    this.filtroEstado.set('todos');
  }

  actualizarBusqueda(valor: string): void { this.busqueda.set(valor); }
  actualizarExistencia(valor: string): void {
    if (valor === 'todos' || valor === 'disponible' || valor === 'agotado') {
      this.filtroExistencia.set(valor);
    }
  }
  actualizarEstado(valor: string): void {
    if (valor === 'todos' || valor === 'activos' || valor === 'inactivos') {
      this.filtroEstado.set(valor);
    }
  }

  // Historial de movimientos: filtros paginados consultados a Flask.
  movimientos = signal<MovimientoInsumo[]>([]);
  cargandoMovimientos = signal(false);
  errorMovimientos = signal('');
  movimientosConsultados = signal(false);
  filtroTipoMovimiento = signal<TipoMovimientoInsumo | ''>('');
  filtroInsumoMovimiento = signal<number | null>(null);
  paginaMovimientos = signal(1);
  readonly limiteMovimientos = 10;
  totalMovimientos = signal(0);
  totalPaginasMovimientos = signal(0);

  cambiarTipoMovimiento(tipo: string): void {
    if (tipo !== '' && tipo !== 'entrada' && tipo !== 'salida' && tipo !== 'ajuste') return;
    this.filtroTipoMovimiento.set(tipo as TipoMovimientoInsumo | '');
    this.paginaMovimientos.set(1);
    this.cargarMovimientos();
  }

  cambiarInsumoMovimiento(valor: string | number): void {
    const id = Number(valor);
    this.filtroInsumoMovimiento.set(Number.isInteger(id) && id > 0 ? id : null);
    this.paginaMovimientos.set(1);
    this.cargarMovimientos();
  }

  cambiarPaginaMovimientos(pagina: number): void {
    if (pagina < 1 || pagina > this.totalPaginasMovimientos() || this.cargandoMovimientos()) return;
    this.paginaMovimientos.set(pagina);
    this.cargarMovimientos();
  }

  // Si se cambian los filtros durante una petición, se ignora su respuesta antigua.
  private consultaMovimientosId = 0;

  cargarMovimientos(): void {
    const consultaId = ++this.consultaMovimientosId;
    this.cargandoMovimientos.set(true);
    this.errorMovimientos.set('');

    this.materiasPrimasService.obtenerMovimientos({
      tipo: this.filtroTipoMovimiento(),
      insumo_id: this.filtroInsumoMovimiento(),
      pagina: this.paginaMovimientos(),
      limite: this.limiteMovimientos
    }).pipe(finalize(() => {
      if (consultaId === this.consultaMovimientosId) this.cargandoMovimientos.set(false);
    })).subscribe({
      next: respuesta => {
        if (consultaId !== this.consultaMovimientosId) return;
        this.movimientos.set(respuesta.movimientos ?? []);
        this.totalMovimientos.set(respuesta.total);
        this.totalPaginasMovimientos.set(respuesta.total_paginas);
        this.movimientosConsultados.set(true);
      },
      error: err => {
        if (consultaId !== this.consultaMovimientosId) return;
        console.error('Error al consultar movimientos:', err);
        this.movimientosConsultados.set(false);
        this.movimientos.set([]);
        if (err.status === 401) {
          this.errorMovimientos.set('Tu sesión expiró. Inicia sesión nuevamente.');
        } else if (err.status === 403) {
          this.errorMovimientos.set('No tienes permisos para consultar los movimientos.');
        } else {
          this.errorMovimientos.set('No se pudo consultar el historial. Comprueba la conexión con Flask.');
        }
      }
    });
  }

  // Límites y alertas: operaciones separadas del registro de entradas.
  alertas = signal<AlertaAbastecimiento[]>([]);
  resumenAlertas = signal<ResumenAlertasAbastecimiento | null>(null);
  cargandoAlertas = signal(false);
  errorAlertas = signal('');
  alertasConsultadas = signal(false);
  filtroAlerta = signal<'todas' | 'atencion' | 'sin_configurar'>('todas');
  private consultaAlertasId = 0;

  alertasFiltradas = computed(() => {
    const filtro = this.filtroAlerta();
    return this.alertas().filter(item => {
      if (filtro === 'atencion') return item.estado === 'reabastecer' || item.estado === 'sin_existencia';
      if (filtro === 'sin_configurar') return item.estado === 'sin_configurar';
      return true;
    });
  });

  cargarAlertas(): void {
    const consultaId = ++this.consultaAlertasId;
    this.cargandoAlertas.set(true);
    this.errorAlertas.set('');

    this.materiasPrimasService.obtenerAlertas()
      .pipe(finalize(() => {
        if (consultaId === this.consultaAlertasId) this.cargandoAlertas.set(false);
      }))
      .subscribe({
        next: respuesta => {
          if (consultaId !== this.consultaAlertasId) return;
          this.alertas.set(respuesta.alertas ?? []);
          this.resumenAlertas.set(respuesta.resumen);
          this.alertasConsultadas.set(true);
        },
        error: err => {
          if (consultaId !== this.consultaAlertasId) return;
          this.alertasConsultadas.set(false);
          this.alertas.set([]);
          this.resumenAlertas.set(null);
          this.errorAlertas.set(err.status === 401
            ? 'Tu sesión expiró. Inicia sesión nuevamente.'
            : err.status === 403
              ? 'No tienes permisos para consultar alertas.'
              : 'No se pudieron consultar las alertas. Comprueba Flask.');
        }
      });
  }

  insumoLimites = signal<AlertaAbastecimiento | null>(null);
  stockMinimo = '';
  stockMaximo = '';
  guardandoLimites = signal(false);
  confirmandoLimites = signal(false);
  errorLimites = signal('');
  mensajeLimites = signal('');

  abrirLimites(alerta: AlertaAbastecimiento): void {
    if (this.guardandoLimites()) return;
    const insumo = this.materiasPrimas().find(i => i.id === alerta.insumo_id);
    if (!insumo?.activo) return;
    this.insumoLimites.set(alerta);
    this.stockMinimo = alerta.stock_minimo == null ? '' : String(alerta.stock_minimo);
    this.stockMaximo = alerta.stock_maximo == null ? '' : String(alerta.stock_maximo);
    this.confirmandoLimites.set(false);
    this.errorLimites.set('');
    this.mensajeLimites.set('');
  }

  cerrarLimites(): void {
    if (this.guardandoLimites()) return;
    this.insumoLimites.set(null);
    this.confirmandoLimites.set(false);
    this.errorLimites.set('');
  }

  limitesValidos(): boolean {
    const expresion = /^\d+(?:\.\d{1,4})?$/;
    const a = this.stockMinimo.trim();
    const b = this.stockMaximo.trim();
    if (!expresion.test(a) || !expresion.test(b)) return false;
    const minimo = Number(a);
    const maximo = Number(b);
    return Number.isFinite(minimo) && Number.isFinite(maximo)
      && minimo >= 0 && maximo > minimo && maximo <= 1000000;
  }

  revisarLimites(): void {
    this.errorLimites.set('');
    if (!this.insumoLimites()) {
      this.errorLimites.set('Selecciona una materia prima activa.');
      return;
    }
    if (!this.limitesValidos()) {
      this.errorLimites.set('Introduce valores de 0 a 1,000,000, con hasta 4 decimales. El máximo debe ser mayor que el mínimo.');
      return;
    }
    this.confirmandoLimites.set(true);
  }

  guardarLimites(): void {
    const insumo = this.insumoLimites();
    if (!insumo || this.guardandoLimites() || !this.confirmandoLimites() || !this.limitesValidos()) return;
    this.guardandoLimites.set(true);
    this.errorLimites.set('');
    this.mensajeLimites.set('');

    this.materiasPrimasService.guardarLimites(insumo.insumo_id, this.stockMinimo.trim(), this.stockMaximo.trim())
      .pipe(finalize(() => this.guardandoLimites.set(false)))
      .subscribe({
        next: respuesta => {
          this.mensajeLimites.set(`Límites de ${respuesta.limite.insumo} guardados correctamente.`);
          this.insumoLimites.set(null);
          this.confirmandoLimites.set(false);
          this.cargarAlertas();
        },
        error: err => {
          this.confirmandoLimites.set(false);
          if (err.status === 400 || err.status === 404 || err.status === 409) {
            this.errorLimites.set(err.error?.message || 'No se pudieron validar los límites.');
          } else if (err.status === 401) {
            this.errorLimites.set('Tu sesión expiró. Inicia sesión nuevamente.');
          } else if (err.status === 403) {
            this.errorLimites.set('No tienes permisos para cambiar los límites.');
          } else {
            this.errorLimites.set('No se pudo verificar si se guardaron los límites. Actualiza las alertas antes de reintentar.');
          }
        }
      });
  }

}
