import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import {
  InventariosProductosResponse,
  InventariosInsumosResponse
} from '../models/inventario.model';

@Injectable({
  providedIn: 'root'
})
export class InventariosService {

  private http = inject(HttpClient);

  private apiUrl =
    'https://panaderia-backend-8h4o.onrender.com/api/inventarios/productos';

  obtenerInventarioProductos():
    Observable<InventariosProductosResponse> {

    return this.http.get<InventariosProductosResponse>(
      this.apiUrl
    );
  }

  obtenerInventarioInsumos():
  Observable<InventariosInsumosResponse> {

  return this.http.get<InventariosInsumosResponse>(
    'https://panaderia-backend-8h4o.onrender.com/api/inventarios/insumos'
  );
}
}
