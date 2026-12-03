import { Injectable, computed, signal } from '@angular/core';
import { PanTienda, RenglonTienda } from '../models/tienda.model';

@Injectable({ providedIn: 'root' })
export class CarritoService {
  private readonly clave = 'elfaro_carrito_tienda_v1';
  private readonly filas = signal<RenglonTienda[]>(this.leerGuardado());
  readonly renglones = this.filas.asReadonly();
  readonly piezas = computed(() => this.filas().reduce((total, r) => total + r.cantidad, 0));
  readonly total = computed(() => this.filas().reduce((total, r) => total + Math.round(r.producto.precio * 100) * r.cantidad, 0) / 100);

  private leerGuardado(): RenglonTienda[] {
    try {
      const dato = localStorage.getItem(this.clave);
      const raw: unknown = dato ? JSON.parse(dato) : [];
      if (!Array.isArray(raw)) return [];
      return raw.filter((r: any) => r && r.producto && Number.isInteger(r.producto.id) && r.producto.id > 0 &&
        Number.isFinite(r.producto.precio) && r.producto.precio > 0 && Number.isInteger(r.cantidad) && r.cantidad > 0)
        .map((r: RenglonTienda) => ({ producto: r.producto, cantidad: r.cantidad }));
    } catch { return []; }
  }

  private guardar(filas: RenglonTienda[]) {
    this.filas.set(filas);
    try { localStorage.setItem(this.clave, JSON.stringify(filas)); } catch { /* Navegador sin almacenamiento */ }
  }

  agregar(producto: PanTienda): boolean {
    if (!Number.isInteger(producto.id) || producto.precio <= 0 || producto.disponible < 1) return false;
    const filas = this.filas();
    const anterior = filas.find(r => r.producto.id === producto.id);
    const maximo = Math.floor(producto.disponible);
    if (anterior && anterior.cantidad >= maximo) return false;
    this.guardar(anterior
      ? filas.map(r => r.producto.id === producto.id ? { producto, cantidad: r.cantidad + 1 } : r)
      : [...filas, { producto, cantidad: 1 }]);
    return true;
  }

  cantidad(id: number, nuevaCantidad: number): void {
    if (!Number.isInteger(nuevaCantidad)) return;
    if (nuevaCantidad <= 0) { this.quitar(id); return; }
    this.guardar(this.filas().map(r => r.producto.id === id
      ? { ...r, cantidad: Math.min(nuevaCantidad, Math.floor(r.producto.disponible)) }
      : r).filter(r => r.cantidad > 0));
  }
  quitar(id: number): void { this.guardar(this.filas().filter(r => r.producto.id !== id)); }
  limpiar(): void { this.guardar([]); }

  // Revisa precios y existencias con el catalogo ACTUAL de Flask.
  // El servidor tambien debe volver a validar ambos datos al crear el pedido.
  sincronizar(catalogo: PanTienda[]): void {
    const mapa = new Map(catalogo.map(p => [p.id, p]));
    this.guardar(this.filas().flatMap(r => {
      const actual = mapa.get(r.producto.id);
      if (!actual || actual.disponible < 1 || actual.precio <= 0) return [];
      return [{ producto: actual, cantidad: Math.min(r.cantidad, Math.floor(actual.disponible)) }];
    }));
  }
}
