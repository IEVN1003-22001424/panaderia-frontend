import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthService } from './auth';
import { CorteCajaDetalleResponse, CortesCajaListaResponse } from '../models/corte-caja.model';

@Injectable({ providedIn: 'root' })
export class CortesCajaService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly base = 'https://panaderia-backend-8h4o.onrender.com/api/cortes-caja';

  private headers(): HttpHeaders {
    return new HttpHeaders({ Authorization: `Bearer ${this.auth.obtenerToken() ?? ''}` });
  }

  listar(pagina = 1, limite = 10, fecha = ''): Observable<CortesCajaListaResponse> {
    let params = new HttpParams()
      .set('pagina', String(pagina))
      .set('limite', String(limite));
    if (fecha) params = params.set('fecha', fecha);
    return this.http.get<CortesCajaListaResponse>(`${this.base}/`, {
      headers: this.headers(), params
    });
  }

  obtener(id: number): Observable<CorteCajaDetalleResponse> {
    return this.http.get<CorteCajaDetalleResponse>(`${this.base}/${id}`, {
      headers: this.headers()
    });
  }
}
