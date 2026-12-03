import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';

import { AuthService } from './auth';
import {
  CrearLoteRequest,
  CrearLoteResponse,
  IniciarLoteResponse,
  FinalizarLoteRequest,
  FinalizarLoteResponse,
  HistorialLotesResponse,
  EstadoLote,
  ConsultarLoteResponse,
  TrazabilidadResponse
} from '../models/produccion.model';

@Injectable({ providedIn: 'root' })
export class ProduccionService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private apiUrl = 'https://panaderia-backend-8h4o.onrender.com/api/produccion';

  private headers(): HttpHeaders | null {
    const token = this.authService.obtenerToken();
    return token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : null;
  }

  crearLote(datos: CrearLoteRequest): Observable<CrearLoteResponse> {
    const headers = this.headers();
    if (!headers) return throwError(() => ({ status: 401 }));
    return this.http.post<CrearLoteResponse>(`${this.apiUrl}/lotes`, datos, { headers });
  }

  iniciarLote(loteId: number): Observable<IniciarLoteResponse> {
    const headers = this.headers();
    if (!headers) return throwError(() => ({ status: 401 }));
    return this.http.post<IniciarLoteResponse>(
      `${this.apiUrl}/lotes/${loteId}/iniciar`, {}, { headers }
    );
  }

  finalizarLote(loteId: number, datos: FinalizarLoteRequest): Observable<FinalizarLoteResponse> {
    const headers = this.headers();
    if (!headers) return throwError(() => ({ status: 401 }));
    return this.http.post<FinalizarLoteResponse>(
      `${this.apiUrl}/lotes/${loteId}/finalizar`, datos, { headers }
    );
  }

  listarLotes(
    pagina: number = 1,
    limite: number = 10,
    estado: EstadoLote | '' = ''
  ): Observable<HistorialLotesResponse> {
    const headers = this.headers();
    if (!headers) return throwError(() => ({ status: 401 }));

    let params = new HttpParams()
      .set('pagina', String(pagina))
      .set('limite', String(limite));
    if (estado) params = params.set('estado', estado);

    return this.http.get<HistorialLotesResponse>(
      `${this.apiUrl}/lotes`,
      { headers, params }
    );
  }

  consultarLote(loteId: number): Observable<ConsultarLoteResponse> {
    const headers = this.headers();
    if (!headers) return throwError(() => ({ status: 401 }));
    return this.http.get<ConsultarLoteResponse>(
      `${this.apiUrl}/lotes/${loteId}`, { headers }
    );
  }

  consultarTrazabilidad(loteId: number): Observable<TrazabilidadResponse> {
    const headers = this.headers();
    if (!headers) return throwError(() => ({ status: 401 }));
    return this.http.get<TrazabilidadResponse>(
      `${this.apiUrl}/lotes/${loteId}/trazabilidad`, { headers }
    );
  }

}
