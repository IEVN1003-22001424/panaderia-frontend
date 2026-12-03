
import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

import {
  Usuario,
  LoginRequest,
  LoginResponse,
  PerfilResponse
} from '../models/auth.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private http = inject(HttpClient);

  private apiUrl = 'https://panaderia-backend-8h4o.onrender.com/api/auth';

  private readonly tokenKey = 'elfaro_access_token';

  usuario = signal<Usuario | null>(null);

  iniciarSesion(datos: LoginRequest): Observable<LoginResponse> {

    return this.http.post<LoginResponse>(
      `${this.apiUrl}/login`,
      datos
    ).pipe(
      tap(respuesta => {
        sessionStorage.setItem(
          this.tokenKey,
          respuesta.access_token
        );

        this.usuario.set(respuesta.usuario);
      })
    );
  }

  obtenerToken(): string | null {
    return sessionStorage.getItem(this.tokenKey);
  }

  obtenerPerfil(): Observable<PerfilResponse> {
    return this.http.get<PerfilResponse>(
      `${this.apiUrl}/me`,
      {
        headers: {
          Authorization: `Bearer ${this.obtenerToken()}`
        }
      }
    );
  }

  restaurarSesion(): Observable<PerfilResponse> {
    return this.obtenerPerfil().pipe(
      tap(respuesta => {
        this.usuario.set(respuesta.usuario);
      })
    );
  }

  tieneRol(rol: string): boolean {
    return this.usuario()?.roles.includes(rol) ?? false;
  }

  cerrarSesion(): void {
    sessionStorage.removeItem(this.tokenKey);
    this.usuario.set(null);
  }
}
