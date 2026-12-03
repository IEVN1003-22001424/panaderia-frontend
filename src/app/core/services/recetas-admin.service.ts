import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';

export interface RecetaLista {
  id: number; producto_id: number; producto: string; rendimiento: number;
  version: number; activa: boolean; ingredientes: number;
}
export interface RecetaIngrediente {
  insumo_id: number; ingrediente: string; cantidad: number;
}
export interface RecetaDetalle {
  id: number; producto_id: number; producto: string; unidad: string;
  rendimiento: number; activa: boolean; instrucciones: string; ingredientes: RecetaIngrediente[];
}
export interface Opcion { id: number; nombre: string; unidad?: string; }
export interface CrearReceta {
  producto_id: number; rendimiento: number; instrucciones: string;
  ingredientes: { insumo_id: number; cantidad: number }[];
}

@Injectable({ providedIn: 'root' })
export class RecetasAdminService {
  private http = inject(HttpClient);
  private base = 'https://panaderia-backend-8h4o.onrender.com/api/recetas-admin';
  private opciones = { get headers(): HttpHeaders {
    const token = sessionStorage.getItem('elfaro_access_token');
    return new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
  }};

  listar() {
    return this.http.get<{status: string; recetas: RecetaLista[]}>(`${this.base}/`, {headers: this.opciones.headers});
  }
  detalle(id: number) {
    return this.http.get<{status: string; receta: RecetaDetalle}>(`${this.base}/${id}`, {headers: this.opciones.headers});
  }
  catalogos() {
    return this.http.get<{status: string; productos: Opcion[]; insumos: Opcion[]}>(`${this.base}/opciones`, {headers: this.opciones.headers});
  }
  crear(datos: CrearReceta) {
    return this.http.post<{status: string; message: string; receta_id: number}>(`${this.base}/`, datos, {headers: this.opciones.headers});
  }
}
