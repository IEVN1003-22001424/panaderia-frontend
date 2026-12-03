import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { RespuestaCostosPrecios } from '../models/costo-precio.model';

@Injectable({ providedIn: 'root' })
export class CostosPreciosService {
  private readonly http = inject(HttpClient);
  private readonly base = 'https://panaderia-backend-8h4o.onrender.com/api/costos-precios/';

  consultar() {
    const token = sessionStorage.getItem('elfaro_access_token');
    const headers = new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
    return this.http.get<RespuestaCostosPrecios>(this.base, { headers });
  }
}
