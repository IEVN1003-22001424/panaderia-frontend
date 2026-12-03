import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CatalogoTiendaResponse } from '../models/tienda.model';

@Injectable({ providedIn: 'root' })
export class TiendaService {
  private readonly http = inject(HttpClient);
  private readonly base = 'http://127.0.0.1:5000/api';

  listar() {
    // Consulta publica: no requiere JWT.
    return this.http.get<CatalogoTiendaResponse>(`${this.base}/tienda/productos`);
  }
}
