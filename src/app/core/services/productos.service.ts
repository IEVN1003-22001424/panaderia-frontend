import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { forkJoin } from 'rxjs';
import { NuevoProducto } from '../models/productos.model';

@Injectable({ providedIn: 'root' })
export class ProductosService {
  private readonly http = inject(HttpClient);
  private readonly base = 'https://panaderia-backend-8h4o.onrender.com/api';

  private headers(): HttpHeaders {
    const token = sessionStorage.getItem('elfaro_access_token');

    return new HttpHeaders(
      token ? { Authorization: `Bearer ${token}` } : {}
    );
  }

  catalogoEInventario() {
    return forkJoin({
      catalogo: this.http.get<unknown>(
        `${this.base}/productos-admin/`,
        { headers: this.headers() }
      ),
      inventario: this.http.get<unknown>(
        `${this.base}/inventarios/productos`,
        { headers: this.headers() }
      )
    });
  }

  crear(datos: NuevoProducto) {
    return this.http.post<{
      status: string;
      producto: { id: number };
      message: string;
    }>(
      `${this.base}/productos-admin/`,
      datos,
      { headers: this.headers() }
    );
  }

  editar(id: number, datos: NuevoProducto) {
    return this.http.put<{
      status: string;
      message: string;
    }>(
      `${this.base}/productos-admin/${id}`,
      datos,
      { headers: this.headers() }
    );
  }

  eliminar(id: number) {
    return this.http.delete<{
      status: string;
      message: string;
    }>(
      `${this.base}/productos-admin/${id}`,
      { headers: this.headers() }
    );
  }

  reactivar(id: number) {
    return this.http.patch<{
      status: string;
      message: string;
    }>(
      `${this.base}/productos-admin/${id}/reactivar`,
      {},
      { headers: this.headers() }
    );
  }
}
