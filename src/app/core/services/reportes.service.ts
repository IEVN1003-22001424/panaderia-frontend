import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { ReporteVentas } from '../models/reporte.model';

@Injectable({ providedIn: 'root' })
export class ReportesService {
  private readonly http = inject(HttpClient);
  private readonly url = 'https://panaderia-backend-8h4o.onrender.com/api/reportes/ventas';

  consultar(desde: string, hasta: string) {
    const token = sessionStorage.getItem('elfaro_access_token');
    const headers = new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
    return this.http.get<ReporteVentas>(this.url, { headers, params: { desde, hasta } });
  }
}
