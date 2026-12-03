import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  OrdenesCompraResponse,
  OrdenCompraDetalleResponse,
  NuevaOrdenCompraRequest,
  CrearOrdenCompraResponse,
} from '../models/compra.model';

@Injectable({ providedIn: 'root' })
export class ComprasService {
  private readonly http = inject(HttpClient);
  private readonly url = 'https://panaderia-backend-8h4o.onrender.com/api/compras/';

  private headers(): HttpHeaders {
    const token = sessionStorage.getItem('elfaro_access_token');
    return new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
  }

  listar(pagina = 1, limite = 10, estado = ''): Observable<OrdenesCompraResponse> {
    const params = new HttpParams()
      .set('pagina', String(pagina))
      .set('limite', String(limite))
      .set('estado', estado);
    return this.http.get<OrdenesCompraResponse>(this.url, {
      params,
      headers: this.headers(),
    });
  }

  crear(datos: NuevaOrdenCompraRequest): Observable<CrearOrdenCompraResponse> {
    return this.http.post<CrearOrdenCompraResponse>(this.url, datos, { headers: this.headers() });
  }

  detalle(compraId: number): Observable<OrdenCompraDetalleResponse> {
    return this.http.get<OrdenCompraDetalleResponse>(`${this.url}${compraId}`, {
      headers: this.headers(),
    });
  }
}
