import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';

import { AuthService } from './auth';
import { CatalogoMateriasPrimasResponse, EntradaMateriaPrimaRequest, EntradaMateriaPrimaResponse, HistorialMovimientosInsumosResponse, FiltrosMovimientosInsumos, AlertasAbastecimientoResponse, GuardarLimitesResponse, PropuestaCompraResponse } from '../models/materia-prima.model';

@Injectable({ providedIn: 'root' })
export class MateriasPrimasService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly url = 'http://127.0.0.1:5000/api/inventarios/insumos/catalogo';

  private autorizacion(): HttpHeaders {
    const token = this.auth.obtenerToken();
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }

  obtenerCatalogo(): Observable<CatalogoMateriasPrimasResponse> {
    const token = this.auth.obtenerToken();

    if (!token) {
      return throwError(() => ({ status: 401, message: 'Sesión no disponible' }));
    }

    return this.http.get<CatalogoMateriasPrimasResponse>(this.url, { headers: this.autorizacion() });
  }
  registrarEntrada(datos: EntradaMateriaPrimaRequest): Observable<EntradaMateriaPrimaResponse> {
    if (!this.auth.obtenerToken()) {
      return throwError(() => ({ status: 401, message: 'Sesión no disponible' }));
    }
    return this.http.post<EntradaMateriaPrimaResponse>(
      'http://127.0.0.1:5000/api/inventarios/insumos/entradas',
      datos,
      { headers: this.autorizacion() }
    );
  }

  obtenerMovimientos(filtros: FiltrosMovimientosInsumos = {}): Observable<HistorialMovimientosInsumosResponse> {
    if (!this.auth.obtenerToken()) {
      return throwError(() => ({ status: 401, message: 'Sesión no disponible' }));
    }

    let params = new HttpParams()
      .set('pagina', String(filtros.pagina ?? 1))
      .set('limite', String(filtros.limite ?? 10));

    if (filtros.tipo) {
      params = params.set('tipo', filtros.tipo);
    }
    if (filtros.insumo_id != null) {
      params = params.set('insumo_id', String(filtros.insumo_id));
    }

    return this.http.get<HistorialMovimientosInsumosResponse>(
      'http://127.0.0.1:5000/api/inventarios/insumos/movimientos',
      { headers: this.autorizacion(), params }
    );
  }

  obtenerAlertas(): Observable<AlertasAbastecimientoResponse> {
    if (!this.auth.obtenerToken()) {
      return throwError(() => ({ status: 401, message: 'Sesión no disponible' }));
    }
    return this.http.get<AlertasAbastecimientoResponse>(
      'http://127.0.0.1:5000/api/inventarios/insumos/alertas',
      { headers: this.autorizacion() }
    );
  }

  guardarLimites(insumoId: number, minimo: string, maximo: string): Observable<GuardarLimitesResponse> {
    if (!this.auth.obtenerToken()) {
      return throwError(() => ({ status: 401, message: 'Sesión no disponible' }));
    }
    return this.http.put<GuardarLimitesResponse>(
      `http://127.0.0.1:5000/api/inventarios/insumos/${insumoId}/limites`,
      { stock_minimo: minimo, stock_maximo: maximo },
      { headers: this.autorizacion() }
    );
  }

  obtenerPropuestaCompra(): Observable<PropuestaCompraResponse> {
    if (!this.auth.obtenerToken()) {
      return throwError(() => ({ status: 401, message: 'Sesión no disponible' }));
    }
    return this.http.get<PropuestaCompraResponse>(
      'http://127.0.0.1:5000/api/inventarios/insumos/propuesta-compra',
      { headers: this.autorizacion() }
    );
  }

}
