import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  RecetasAdminService, RecetaLista, RecetaDetalle, Opcion
} from '../../core/services/recetas-admin.service';

@Component({
  selector: 'app-recetas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './recetas.html'
})
export class Recetas implements OnInit {
  private api = inject(RecetasAdminService);
  recetas = signal<RecetaLista[]>([]);
  detalle = signal<RecetaDetalle | null>(null);
  productos = signal<Opcion[]>([]);
  insumos = signal<Opcion[]>([]);
  buscar = signal('');
  cargando = signal(false);
  guardando = signal(false);
  creando = signal(false);
  error = signal('');
  aviso = signal('');
  nuevo = this.formularioVacio();
  filtradas = computed(() => this.recetas().filter(r =>
    r.producto.toLowerCase().includes(this.buscar().toLowerCase())
  ));

  ngOnInit() { this.cargar(); }

  private formularioVacio() {
    return {
      producto_id: 0, rendimiento: 1, instrucciones: '',
      ingredientes: [{ insumo_id: 0, cantidad: 0 }]
    };
  }

  cargar() {
    this.cargando.set(true);
    this.api.listar().subscribe({
      next: r => { this.recetas.set(r.recetas || []); this.cargando.set(false); },
      error: e => { this.error.set(e.error?.message || 'No se pudieron consultar recetas.'); this.cargando.set(false); }
    });
    this.api.catalogos().subscribe({
      next: r => { this.productos.set(r.productos || []); this.insumos.set(r.insumos || []); },
      error: () => { this.error.set('No se pudieron cargar los productos e ingredientes.'); }
    });
  }

  ver(id: number) {
    this.error.set(''); this.detalle.set(null);
    this.api.detalle(id).subscribe({
      next: r => this.detalle.set(r.receta),
      error: e => this.error.set(e.error?.message || 'No se pudo abrir la receta.')
    });
  }

  agregarIngrediente() {
    if (this.nuevo.ingredientes.length < 40) {
      this.nuevo.ingredientes.push({ insumo_id: 0, cantidad: 0 });
    }
  }

  quitarIngrediente(index: number) {
    if (this.nuevo.ingredientes.length > 1) this.nuevo.ingredientes.splice(index, 1);
  }

  guardar() {
    this.error.set(''); this.aviso.set('');
    const n = this.nuevo;
    if (!Number.isInteger(n.producto_id) || n.producto_id <= 0 ||
        !Number.isInteger(n.rendimiento) || n.rendimiento <= 0 ||
        n.ingredientes.some(i => !Number.isInteger(i.insumo_id) || i.insumo_id <= 0 || i.cantidad <= 0 || !Number.isFinite(i.cantidad)) ||
        new Set(n.ingredientes.map(i => i.insumo_id)).size !== n.ingredientes.length) {
      this.error.set('Revisa el producto, rendimiento e ingredientes. No repitas insumos.');
      return;
    }
    this.guardando.set(true);
    this.api.crear({producto_id: n.producto_id, rendimiento: n.rendimiento, instrucciones: n.instrucciones, ingredientes: n.ingredientes}).subscribe({
      next: r => {
        this.guardando.set(false);
        this.creando.set(false);
        this.nuevo = this.formularioVacio();
        this.aviso.set(`Receta registrada (#${r.receta_id}). Ya puedes seleccionarla en Producción.`);
        this.cargar();
        this.ver(r.receta_id);
      },
      error: e => {
        this.guardando.set(false);
        this.error.set(e.error?.message || 'No se pudo guardar la receta.');
      }
    });
  }
}
