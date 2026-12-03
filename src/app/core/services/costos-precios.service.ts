import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { RespuestaCostosPrecios } from '../models/costo-precio.model';

@Injectable({ providedIn: 'root' })
export class CostosPreciosService {
  private readonly http = inject(HttpClient);
  private readonly base = 'http://127.0.0.1:5000/api/costos-precios/';

  consultar() {
    const token = sessionStorage.getItem('elfaro_access_token');
    const headers = new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
    return this.http.get<RespuestaCostosPrecios>(this.base, { headers });
  }
}
