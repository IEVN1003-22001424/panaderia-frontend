import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './auth';
import {
  DevolucionCreadaResponse, DevolucionDetalle, DevolucionesResponse,
  ResolucionDevolucionResponse, SolicitudDevolucion
} from '../models/devolucion.model';

@Injectable({ providedIn: 'root' })
export class DevolucionesService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly base = 'https://panaderia-backend-8h4o.onrender.com/api';
  private options() {
    return { headers: new HttpHeaders({ Authorization: `Bearer ${this.auth.obtenerToken() ?? ''}` }) };
  }
  listado(pagina = 1, estado = '', ventaId?: number): Observable<DevolucionesResponse> {
    let params = new HttpParams().set('pagina', pagina).set('limite', 10);
    if (estado) params = params.set('estado', estado);
    if (ventaId) params = params.set('venta_id', ventaId);
    return this.http.get<DevolucionesResponse>(`${this.base}/devoluciones/`, { ...this.options(), params });
  }
  detalle(id: number): Observable<{ status: string; devolucion: DevolucionDetalle }> {
    return this.http.get<{ status: string; devolucion: DevolucionDetalle }>(`${this.base}/devoluciones/${id}`, this.options());
  }
  solicitar(datos: SolicitudDevolucion): Observable<DevolucionCreadaResponse> {
    return this.http.post<DevolucionCreadaResponse>(`${this.base}/devoluciones/`, datos, this.options());
  }
  aprobar(id: number): Observable<ResolucionDevolucionResponse> {
    return this.http.post<ResolucionDevolucionResponse>(`${this.base}/devoluciones/${id}/aprobar`, {}, this.options());
  }
  rechazar(id: number): Observable<ResolucionDevolucionResponse> {
    return this.http.post<ResolucionDevolucionResponse>(`${this.base}/devoluciones/${id}/rechazar`, {}, this.options());
  }
  miSesion(): Observable<{ usuario?: { roles?: Array<string | { nombre: string }> } }> {
    return this.http.get<{ usuario?: { roles?: Array<string | { nombre: string }> } }>(`${this.base}/auth/me`, this.options());
  }
}
