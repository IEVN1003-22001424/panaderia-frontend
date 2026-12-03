import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { DashboardResumen } from '../models/dashboard.model';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly base = 'https://panaderia-backend-8h4o.onrender.com/api/dashboard/resumen';

  consultar(dias: 7 | 30) {
    const token = sessionStorage.getItem('elfaro_access_token');
    const headers = new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
    return this.http.get<DashboardResumen>(this.base, { headers, params: { dias } });
  }
}
