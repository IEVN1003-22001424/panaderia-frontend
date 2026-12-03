import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { forkJoin, map, Observable } from 'rxjs';
import { AuthService } from './auth';
import { ResumenCajaResponse } from '../models/resumen-caja.model';

@Injectable({ providedIn: 'root' })
export class ResumenCajaService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly base = 'https://panaderia-backend-8h4o.onrender.com/api';

  consultar(fecha: string): Observable<ResumenCajaResponse> {
    const token = this.auth.obtenerToken() ?? '';
    const params = new HttpParams().set('fecha', fecha);
    const headers = new HttpHeaders({ Authorization: `Bearer ${token}` });
    const caja$ = this.http.get<Omit<ResumenCajaResponse, 'ventas_web'>>(
      `${this.base}/reembolsos/resumen-caja`, { headers, params }
    );
    const web$ = this.http.get<{
      status: 'ok';
      fecha: string;
      pedidos_web_completados: number;
      ventas_web_simuladas: number;
    }>(`${this.base}/pedidos-web-admin/resumen-ventas`, { headers, params });

    return forkJoin({ caja: caja$, web: web$ }).pipe(
      map(({ caja, web }) => ({
        ...caja,
        ventas_web: {
          pedidos_completados: web.pedidos_web_completados,
          total_simulado: web.ventas_web_simuladas,
          total_general_registrado: caja.ingresos.total + web.ventas_web_simuladas
        }
      }))
    );
  }
}
