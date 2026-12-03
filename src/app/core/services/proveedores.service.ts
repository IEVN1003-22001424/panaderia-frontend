import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import {
  NuevoProveedor,
  ProveedoresRespuesta,
  RegistroProveedorRespuesta,
} from '../models/proveedor.model';

interface CambioEstadoRespuesta {
  status: string;
  message: string;
  proveedor: {
    id: number;
    nombre: string;
    activo: boolean;
  };
}

@Injectable({ providedIn: 'root' })
export class ProveedoresService {

  private readonly http = inject(HttpClient);
  private readonly url = 'https://panaderia-backend-8h4o.onrender.com/api/proveedores/';

  private headers(): HttpHeaders {
    const token = sessionStorage.getItem('elfaro_access_token');

    return new HttpHeaders(
      token ? { Authorization: `Bearer ${token}` } : {}
    );
  }

  listar(
    estado: 'todos' | 'activos' | 'inactivos' = 'todos',
    buscar = ''
  ): Observable<ProveedoresRespuesta> {

    const params = new HttpParams()
      .set('estado', estado)
      .set('buscar', buscar);

    return this.http.get<ProveedoresRespuesta>(this.url, {
      headers: this.headers(),
      params,
    });
  }

  crear(proveedor: NuevoProveedor): Observable<RegistroProveedorRespuesta> {

    return this.http.post<RegistroProveedorRespuesta>(
      this.url,
      proveedor,
      { headers: this.headers() }
    );
  }

  editar(
    id: number,
    proveedor: NuevoProveedor
  ): Observable<RegistroProveedorRespuesta> {

    return this.http.put<RegistroProveedorRespuesta>(
      `${this.url}${id}`,
      proveedor,
      { headers: this.headers() }
    );
  }

  eliminar(id: number): Observable<CambioEstadoRespuesta> {

    return this.http.delete<CambioEstadoRespuesta>(
      `${this.url}${id}`,
      { headers: this.headers() }
    );
  }

  reactivar(id: number): Observable<CambioEstadoRespuesta> {

    return this.http.patch<CambioEstadoRespuesta>(
      `${this.url}${id}/reactivar`,
      {},
      { headers: this.headers() }
    );
  }
}
