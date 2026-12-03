import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { RecepcionesResponse, RecepcionDetalleResponse, ConfirmarRecepcionRequest, ConfirmarRecepcionResponse, PendientesCompraResponse } from '../models/recepcion.model';

@Injectable({ providedIn: 'root' })
export class RecepcionesService {
  private readonly http = inject(HttpClient);
  private readonly url = 'https://panaderia-backend-8h4o.onrender.com/api/recepciones/';

  private headers(): HttpHeaders {
    const token = sessionStorage.getItem('elfaro_access_token');
    return new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
  }

  listar(pagina = 1, limite = 10, estado = '', compraId?: number): Observable<RecepcionesResponse> {
    let params = new HttpParams()
      .set('pagina', String(pagina))
      .set('limite', String(limite))
      .set('estado', estado);
    if (compraId !== undefined) params = params.set('compra_id', String(compraId));
    return this.http.get<RecepcionesResponse>(this.url, { headers: this.headers(), params });
  }

  detalle(id: number): Observable<RecepcionDetalleResponse> {
    return this.http.get<RecepcionDetalleResponse>(`${this.url}${id}`, { headers: this.headers() });
  }

  pendientes(compraId: number): Observable<PendientesCompraResponse> {
    return this.http.get<PendientesCompraResponse>(
      `https://panaderia-backend-8h4o.onrender.com/api/compras/${compraId}/pendientes`,
      { headers: this.headers() }
    );
  }

  enviarOrden(compraId: number): Observable<{ status: string; estado: string; compra_id: number }> {
    return this.http.post<{ status: string; estado: string; compra_id: number }>(
      `https://panaderia-backend-8h4o.onrender.com/api/compras/${compraId}/enviar`, {},
      { headers: this.headers() }
    );
  }

  confirmarCompra(compraId: number, payload: ConfirmarRecepcionRequest): Observable<ConfirmarRecepcionResponse> {
    return this.http.post<ConfirmarRecepcionResponse>(
      `${this.url}compras/${compraId}`, payload,
      { headers: this.headers() }
    );
  }

}
