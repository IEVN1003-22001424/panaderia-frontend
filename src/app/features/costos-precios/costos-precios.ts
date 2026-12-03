import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CostoPrecioProducto } from '../../core/models/costo-precio.model';
import { CostosPreciosService } from '../../core/services/costos-precios.service';

@Component({
  selector: 'app-costos-precios',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './costos-precios.html'
})
export class CostosPrecios implements OnInit {
  private readonly api = inject(CostosPreciosService);
  readonly productos = signal<CostoPrecioProducto[]>([]);
  readonly busqueda = signal('');
  readonly cargando = signal(false);
  readonly error = signal('');

  readonly filtrados = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    return this.productos().filter(p =>
      `${p.nombre} ${p.clave}`.toLowerCase().includes(q)
    );
  });
  readonly calculados = computed(() =>
    this.productos().filter(p => p.estado_costo === 'calculado').length
  );
  readonly sinCalcular = computed(() =>
    this.productos().length - this.calculados()
  );

  ngOnInit(): void { this.cargar(); }

  cargar(): void {
    this.cargando.set(true);
    this.error.set('');
    this.api.consultar().subscribe({
      next: r => { this.productos.set(r.productos || []); this.cargando.set(false); },
      error: e => {
        this.error.set(e.error?.message || 'No se pudieron cargar los costos.');
        this.cargando.set(false);
      }
    });
  }

  moneda(valor: number | null): string {
    return valor === null ? '—' : valor.toLocaleString('es-MX', {
      style: 'currency', currency: 'MXN'
    });
  }
}
