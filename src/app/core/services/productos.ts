import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import {
  Producto,
  ProductosResponse
} from '../models/producto.model';

@Injectable({
  providedIn: 'root'
})
export class ProductosService {

  private http = inject(HttpClient);

  private apiUrl = 'https://panaderia-backend-8h4o.onrender.com/api/productos/';

  obtenerProductos(): Observable<ProductosResponse> {
    return this.http.get<ProductosResponse>(this.apiUrl);
  }

  obtenerProducto(id: number): Observable<{
    status: string;
    producto: Producto;
  }> {
    return this.http.get<{
      status: string;
      producto: Producto;
    }>(`${this.apiUrl}${id}`);
  }
}
