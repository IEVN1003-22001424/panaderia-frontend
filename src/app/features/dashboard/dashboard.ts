import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DashboardService } from '../../core/services/dashboard.service';
import { DashboardResumen } from '../../core/models/dashboard.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.html'
})
export class Dashboard implements OnInit {
  private readonly api = inject(DashboardService);
  readonly dias = signal<7 | 30>(7);
  readonly data = signal<DashboardResumen | null>(null);
  readonly cargando = signal(false);
  readonly error = signal('');

  readonly maxBarra = computed(() => Math.max(1, ...((this.data()?.serie ?? []).map(x => x.mostrador + x.web))));
  readonly maxPiezas = computed(() => Math.max(1, ...((this.data()?.mas_vendidos ?? []).map(x => x.piezas))));
  readonly gananciaConfiable = computed(() => this.data()?.rentabilidad.completa ?? false);

  ngOnInit(): void { this.cargar(); }

  cambiarPeriodo(dias: 7 | 30): void {
    this.dias.set(dias);
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set('');
    this.api.consultar(this.dias()).subscribe({
      next: r => { this.data.set(r); this.cargando.set(false); },
      error: e => {
        this.error.set(e.error?.message || 'No se pudo cargar el dashboard.');
        this.cargando.set(false);
      }
    });
  }

  moneda(valor: number): string {
    return valor.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });
  }
  porcentaje(valor: number, total: number): number { return total > 0 ? Math.min(100, Math.max(0, valor * 100 / total)) : 0; }
  alto(valor: number): number {
    return valor <= 0 ? 0 : Math.max(2, (valor / this.maxBarra()) * 100);
  }
}
