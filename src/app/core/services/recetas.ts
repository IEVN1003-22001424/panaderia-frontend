
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import {
  RecetasResponse,
  RecetaDetalleResponse
} from '../models/receta.model';

@Injectable({
  providedIn: 'root'
})
export class RecetasService {

  private http = inject(HttpClient);

  private apiUrl = 'http://127.0.0.1:5000/api/recetas/';

  obtenerRecetas(): Observable<RecetasResponse> {
    return this.http.get<RecetasResponse>(
      this.apiUrl
    );
  }

  obtenerDetalle(id: number): Observable<RecetaDetalleResponse> {
    return this.http.get<RecetaDetalleResponse>(
      `${this.apiUrl}${id}`
    );
  }
}
