import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';

import { ResumenCajaService } from '../../core/services/resumen-caja.service';
import { ResumenCajaResponse } from '../../core/models/resumen-caja.model';
import { CortesCajaService } from '../../core/services/cortes-caja.service';
import { CorteCaja, CortesCajaListaResponse } from '../../core/models/corte-caja.model';

@Component({
  selector: 'app-cortes-caja',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './cortes-caja.html'
})
export class CortesCaja implements OnInit {
  private readonly resumenApi = inject(ResumenCajaService);
  private readonly cortesApi = inject(CortesCajaService);

  // Se conserva la consulta diaria original del Paso 17.
  readonly cargando = signal(false);
  readonly error = signal('');
  readonly resumen = signal<ResumenCajaResponse | null>(null);
  fechaSeleccionada = this.fechaLocal();
  fechaConsultada = '';

  // Nuevo: consulta de cierres guardados.
  readonly cargandoHistorial = signal(false);
  readonly errorHistorial = signal('');
  readonly historial = signal<CortesCajaListaResponse | null>(null);
  readonly cargandoDetalle = signal(false);
  readonly errorDetalle = signal('');
  readonly detalle = signal<CorteCaja | null>(null);
  fechaFiltro = '';
  paginaHistorial = 1;
  readonly limiteHistorial = 10;

  ngOnInit(): void {
    this.consultar();
    this.consultarHistorial(1);
  }

  private fechaLocal(): string {
    const fecha = new Date();
    const y = fecha.getFullYear();
    const m = String(fecha.getMonth() + 1).padStart(2, '0');
    const d = String(fecha.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  moneda(value: number | null | undefined): string {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency', currency: 'MXN'
    }).format(value ?? 0);
  }

  fechaVisible(value: string | null | undefined): string {
    if (!value) return '—';
    // Las fechas AAAA-MM-DD se muestran sin conversión de zona horaria.
    const dia = value.slice(0, 10);
    const partes = dia.split('-');
    return partes.length === 3
      ? `${partes[2]}/${partes[1]}/${partes[0]}`
      : value;
  }

  nombreResponsable(corte: CorteCaja): string {
    const nombre = [corte.responsable, corte.responsable_apellidos]
      .filter(Boolean).join(' ').trim();
    return nombre || (corte.usuario_cierre_id ? `Usuario #${corte.usuario_cierre_id}` : 'No registrado');
  }

  private mensajeError(e: HttpErrorResponse, alternativo: string): string {
    if (e.status === 401) return 'Tu sesión expiró. Inicia sesión nuevamente.';
    if (e.status === 403) return 'Esta consulta es exclusiva de administradores.';
    return typeof e.error?.message === 'string' ? e.error.message : alternativo;
  }

  consultar(): void {
    const fecha = this.fechaSeleccionada.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
      this.error.set('Selecciona una fecha válida.');
      return;
    }
    if (this.cargando()) return;
    this.cargando.set(true);
    this.error.set('');
    this.resumenApi.consultar(fecha)
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: data => {
          this.resumen.set(data);
          this.fechaConsultada = data.fecha;
        },
        error: (e: HttpErrorResponse) => {
          this.resumen.set(null);
          this.fechaConsultada = '';
          this.error.set(this.mensajeError(e, 'No se pudo consultar el resumen. Comprueba Flask.'));
        }
      });
  }

  consultarHistorial(pagina = 1): void {
    if (this.cargandoHistorial()) return;
    if (pagina < 1) return;
    if (this.fechaFiltro && !/^\d{4}-\d{2}-\d{2}$/.test(this.fechaFiltro)) {
      this.errorHistorial.set('Selecciona una fecha válida para filtrar.');
      return;
    }
    this.cargandoHistorial.set(true);
    this.errorHistorial.set('');
    this.cortesApi.listar(pagina, this.limiteHistorial, this.fechaFiltro)
      .pipe(finalize(() => this.cargandoHistorial.set(false)))
      .subscribe({
        next: data => {
          this.historial.set(data);
          this.paginaHistorial = data.pagina;
          this.detalle.set(null);
        },
        error: (e: HttpErrorResponse) => {
          this.historial.set(null);
          this.errorHistorial.set(this.mensajeError(e, 'No se pudo consultar el historial de cortes.'));
        }
      });
  }

  limpiarFiltro(): void {
    this.fechaFiltro = '';
    this.consultarHistorial(1);
  }

  abrirDetalle(id: number): void {
    if (this.cargandoDetalle()) return;
    this.cargandoDetalle.set(true);
    this.errorDetalle.set('');
    this.detalle.set(null);
    this.cortesApi.obtener(id)
      .pipe(finalize(() => this.cargandoDetalle.set(false)))
      .subscribe({
        next: data => this.detalle.set(data.corte),
        error: (e: HttpErrorResponse) => this.errorDetalle.set(
          this.mensajeError(e, 'No se pudo abrir el detalle del corte.')
        )
      });
  }

  cerrarDetalle(): void {
    this.detalle.set(null);
    this.errorDetalle.set('');
  }
}
