import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './auth';
import { HistorialVentasResponse, VentaDetalle, VentaRegistradaResponse } from '../models/venta.model';

@Injectable({ providedIn: 'root' })
export class VentasService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly base = 'https://panaderia-backend-8h4o.onrender.com/api';
  private options() { return {headers: new HttpHeaders({Authorization: `Bearer ${this.auth.obtenerToken() ?? ''}`})}; }
  productos(): Observable<unknown> { return this.http.get(`${this.base}/productos/`); }
  inventario(): Observable<unknown> { return this.http.get(`${this.base}/inventarios/productos`, this.options()); }
  registrar(productos: Array<{producto_id:number;cantidad:number}>, efectivo: string): Observable<VentaRegistradaResponse> {
    return this.http.post<VentaRegistradaResponse>(`${this.base}/ventas/mostrador`, {productos, efectivo_recibido: efectivo}, this.options());
  }
  historial(pagina = 1, estado = '', canal = ''): Observable<HistorialVentasResponse> {
    let params = new HttpParams().set('pagina', String(pagina)).set('limite', '10');
    if (estado) params = params.set('estado', estado);
    if (canal) params = params.set('canal', canal);
    return this.http.get<HistorialVentasResponse>(`${this.base}/ventas/`, {...this.options(), params});
  }
  detalle(id:number): Observable<{status:string;venta:VentaDetalle}> {
    return this.http.get<{status:string;venta:VentaDetalle}>(`${this.base}/ventas/${id}`, this.options());
  }
}
