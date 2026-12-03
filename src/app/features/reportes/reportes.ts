import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ReportesService } from '../../core/services/reportes.service';
import { ReporteVentas } from '../../core/models/reporte.model';

@Component({
  selector: 'app-reportes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './reportes.html'
})
export class Reportes implements OnInit {
  private readonly api = inject(ReportesService);
  readonly reporte = signal<ReporteVentas | null>(null);
  readonly cargando = signal(false);
  readonly error = signal('');
  desde = '';
  hasta = '';

  ngOnInit(): void {
    const hoy = new Date();
    // Día local, sin conversión UTC para evitar cambios de fecha.
    const local = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    this.hasta = local(hoy);
    hoy.setDate(hoy.getDate() - 29);
    this.desde = local(hoy);
    this.consultar();
  }

  consultar(): void {
    if (!this.desde || !this.hasta || this.desde > this.hasta) {
      this.error.set('Selecciona un rango de fechas válido.');
      return;
    }
    this.cargando.set(true);
    this.error.set('');
    this.api.consultar(this.desde, this.hasta).subscribe({
      next: data => { this.reporte.set(data); this.cargando.set(false); },
      error: err => {
        this.error.set(err.error?.message || 'No se pudo cargar el reporte.');
        this.cargando.set(false);
      }
    });
  }

  moneda(valor: number): string {
    return valor.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });
  }

  descargarCsv(): void {
    const r = this.reporte();
    if (!r) return;
    const escapar = (dato: string | number) => `"${String(dato).replace(/"/g, '""')}"`;
    const filas: (string | number)[][] = [
      ['Fecha', 'Mostrador cobrado', 'Web simulado completado', 'Total comercial', 'Operaciones'],
      ...r.diario.map(x => [x.fecha, x.mostrador, x.web, x.total, x.operaciones]),
      [],
      ['Producto', 'Piezas', 'Importe'],
      ...r.productos.map(x => [x.producto, x.piezas, x.importe])
    ];
    const contenido = '\uFEFF' + filas.map(x => x.map(escapar).join(',')).join('\r\n');
    const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reporte-el-faro-${r.desde}-a-${r.hasta}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
