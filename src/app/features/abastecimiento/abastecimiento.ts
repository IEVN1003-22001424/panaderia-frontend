import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';

import { MateriasPrimasService } from '../../core/services/materias-primas';
import {
  AlertaAbastecimiento,
  EstadoAbastecimiento,
  ResumenAlertasAbastecimiento,
  LineaPropuestaCompra,
  PropuestaCompraResponse
} from '../../core/models/materia-prima.model';

type FiltroAbastecimiento = 'todos' | 'atencion' | EstadoAbastecimiento;

@Component({
  selector: 'app-abastecimiento',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './abastecimiento.html'
})
export class Abastecimiento implements OnInit {
  private readonly materiasPrimasService = inject(MateriasPrimasService);

  readonly alertas = signal<AlertaAbastecimiento[]>([]);
  readonly resumen = signal<ResumenAlertasAbastecimiento | null>(null);
  readonly cargando = signal(false);
  readonly propuesta = signal<LineaPropuestaCompra[]>([]);
  readonly resumenPropuesta = signal<PropuestaCompraResponse | null>(null);
  readonly cargandoPropuesta = signal(false);
  readonly errorPropuesta = signal('');
  readonly cargadaPropuesta = signal(false);
  readonly actualizadoPropuestaEn = signal<Date | null>(null);
  readonly error = signal('');
  readonly cargado = signal(false);
  readonly actualizadoEn = signal<Date | null>(null);

  readonly busqueda = signal('');
  readonly filtro = signal<FiltroAbastecimiento>('atencion');

  readonly filtradas = computed(() => {
    const texto = this.busqueda().trim().toLocaleLowerCase('es');
    const estado = this.filtro();

    return this.alertas().filter(item => {
      const coincideTexto = item.nombre.toLocaleLowerCase('es').includes(texto)
        || item.unidad.toLocaleLowerCase('es').includes(texto);
      const coincideEstado = estado === 'todos'
        || (estado === 'atencion' && (
          item.estado === 'reabastecer'
          || item.estado === 'sin_existencia'
          || item.estado === 'sin_configurar'
        ))
        || item.estado === estado;
      return coincideTexto && coincideEstado;
    });
  });

  readonly totalAtencion = computed(() => {
    const resumen = this.resumen();
    return resumen
      ? resumen.reabastecer + resumen.sin_existencia + resumen.sin_configurar
      : 0;
  });

  readonly necesidades = computed(() => this.alertas().filter(item =>
    (item.estado === 'reabastecer' || item.estado === 'sin_existencia')
    && item.compra_sugerida != null
    && item.compra_sugerida > 0
  ));

  ngOnInit(): void {
    this.actualizarTodo();
  }

  actualizarTodo(): void {
    this.cargarAlertas();
    this.cargarPropuesta();
  }

  cargarPropuesta(): void {
    if (this.cargandoPropuesta()) return;
    this.cargandoPropuesta.set(true);
    this.errorPropuesta.set('');
    this.materiasPrimasService.obtenerPropuestaCompra()
      .pipe(finalize(() => this.cargandoPropuesta.set(false)))
      .subscribe({
        next: respuesta => {
          if (respuesta.status !== 'ok' || !Array.isArray(respuesta.propuesta)) {
            this.cargadaPropuesta.set(false);
            this.resumenPropuesta.set(null);
            this.propuesta.set([]);
            this.errorPropuesta.set('El servidor devolvió una propuesta incompleta.');
            return;
          }
          this.propuesta.set(respuesta.propuesta);
          this.resumenPropuesta.set(respuesta);
          this.actualizadoPropuestaEn.set(new Date());
          this.cargadaPropuesta.set(true);
        },
        error: err => {
          this.cargadaPropuesta.set(false);
          this.resumenPropuesta.set(null);
          this.propuesta.set([]);
          if (err.status === 401) {
            this.errorPropuesta.set('Tu sesión expiró. Inicia sesión nuevamente.');
          } else if (err.status === 403) {
            this.errorPropuesta.set('No tienes permiso para consultar la propuesta de compra.');
          } else {
            this.errorPropuesta.set(err.error?.message || 'No se pudo cargar la propuesta de compra.');
          }
        }
      });
  }

  trackByLinea(_index: number, item: LineaPropuestaCompra): number {
    return item.insumo_id;
  }

  cargarAlertas(): void {
    if (this.cargando()) return;
    this.cargando.set(true);
    this.error.set('');

    this.materiasPrimasService.obtenerAlertas()
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: respuesta => {
          if (respuesta.status !== 'ok' || !respuesta.resumen || !Array.isArray(respuesta.alertas)) {
            this.cargado.set(false);
            this.error.set('El servidor devolvió una respuesta incompleta.');
            return;
          }
          this.alertas.set(respuesta.alertas);
          this.resumen.set(respuesta.resumen);
          this.actualizadoEn.set(new Date());
          this.cargado.set(true);
        },
        error: err => {
          console.error('Error al consultar alertas de abastecimiento:', err);
          this.cargado.set(false);
          if (err.status === 401) {
            this.error.set('La sesión expiró o no es válida. Inicia sesión nuevamente.');
          } else if (err.status === 403) {
            this.error.set('No tienes permisos para consultar el abastecimiento.');
          } else {
            this.error.set(err.error?.message || 'No se pudieron cargar las alertas. Verifica Flask y vuelve a intentar.');
          }
        }
      });
  }

  cambiarFiltro(valor: string): void {
    const filtros: FiltroAbastecimiento[] = [
      'todos', 'atencion', 'suficiente', 'reabastecer', 'sin_existencia', 'sin_configurar'
    ];
    if (filtros.includes(valor as FiltroAbastecimiento)) {
      this.filtro.set(valor as FiltroAbastecimiento);
    }
  }

  etiquetaEstado(estado: EstadoAbastecimiento): string {
    switch (estado) {
      case 'sin_existencia': return 'Sin existencia';
      case 'reabastecer': return 'Reabastecer';
      case 'suficiente': return 'Suficiente';
      case 'sin_configurar': return 'Sin configurar';
    }
  }

  claseEstado(estado: EstadoAbastecimiento): string {
    switch (estado) {
      case 'sin_existencia': return 'bg-red-100 text-red-800';
      case 'reabastecer': return 'bg-amber-100 text-amber-900';
      case 'suficiente': return 'bg-green-100 text-green-800';
      case 'sin_configurar': return 'bg-gray-100 text-gray-700';
    }
  }

  trackByInsumo(_index: number, item: AlertaAbastecimiento): number {
    return item.insumo_id;
  }
}
