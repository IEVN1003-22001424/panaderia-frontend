import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { AuthService } from './auth';
import { FiltrosMovimientosProductos, HistorialMovimientosProductosResponse, SolicitudAjusteProducto, RespuestaAjusteProducto } from '../models/inventario-producto.model';

@Injectable({ providedIn: 'root' })
export class InventariosService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly base = 'https://panaderia-backend-8h4o.onrender.com/api/inventarios';

  private headers(): HttpHeaders {
    return new HttpHeaders({ Authorization: `Bearer ${this.auth.obtenerToken()}` });
  }

  // El endpoint de inventario ya existía antes del paso actual.
  // Se conserva como unknown para normalizar su envoltorio en el componente.
  obtenerProductos(): Observable<unknown> {
    if (!this.auth.obtenerToken()) {
      return throwError(() => ({ status: 401, message: 'Sesión no disponible' }));
    }
    return this.http.get<unknown>(`${this.base}/productos`, { headers: this.headers() });
  }

  ajustarProducto(productoId: number, solicitud: SolicitudAjusteProducto): Observable<RespuestaAjusteProducto> {
    if (!this.auth.obtenerToken()) {
      return throwError(() => ({ status: 401, message: 'Sesión no disponible' }));
    }
    return this.http.post<RespuestaAjusteProducto>(
      `${this.base}/productos/${productoId}/ajustes`,
      solicitud,
      { headers: this.headers() }
    );
  }

  obtenerMovimientos(filtros: FiltrosMovimientosProductos = {}): Observable<HistorialMovimientosProductosResponse> {
    if (!this.auth.obtenerToken()) {
      return throwError(() => ({ status: 401, message: 'Sesión no disponible' }));
    }
    let params = new HttpParams()
      .set('pagina', String(filtros.pagina ?? 1))
      .set('limite', String(filtros.limite ?? 10));
    if (filtros.tipo) params = params.set('tipo', filtros.tipo);
    if (filtros.producto_id != null) params = params.set('producto_id', String(filtros.producto_id));
    return this.http.get<HistorialMovimientosProductosResponse>(`${this.base}/productos/movimientos`, {
      headers: this.headers(), params
    });
  }
}
