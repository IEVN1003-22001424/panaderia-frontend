import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './auth';
import {
  EntregaReembolsoResponse,
  ReembolsoDetalle,
  ReembolsosResponse
} from '../models/reembolso.model';

@Injectable({ providedIn: 'root' })
export class ReembolsosService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly base = 'https://panaderia-backend-8h4o.onrender.com/api';

  private options() {
    return { headers: new HttpHeaders({ Authorization: `Bearer ${this.auth.obtenerToken() ?? ''}` }) };
  }

  listado(pagina = 1, estado = ''): Observable<ReembolsosResponse> {
    let params = new HttpParams().set('pagina', pagina).set('limite', 10);
    if (estado) params = params.set('estado', estado);
    return this.http.get<ReembolsosResponse>(`${this.base}/reembolsos/`, { ...this.options(), params });
  }

  detalle(id: number): Observable<{ status: string; reembolso: ReembolsoDetalle }> {
    return this.http.get<{ status: string; reembolso: ReembolsoDetalle }>(
      `${this.base}/reembolsos/${id}`, this.options()
    );
  }

  registrarEntregaEfectivo(
    id: number,
    referencia: string,
    observaciones: string
  ): Observable<EntregaReembolsoResponse> {
    return this.http.post<EntregaReembolsoResponse>(
      `${this.base}/reembolsos/${id}/entregar`,
      { metodo: 'efectivo', confirmar_entrega: true, referencia, observaciones },
      this.options()
    );
  }
}
