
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

  private apiUrl = 'https://panaderia-backend-8h4o.onrender.com/api/recetas/';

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
