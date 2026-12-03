import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { ListaUsuariosRespuesta } from '../models/usuario.model';

@Injectable({ providedIn: 'root' })
export class UsuariosAdminService {
  private readonly http = inject(HttpClient);
  private readonly base = 'http://127.0.0.1:5000/api/usuarios-admin';

  private headers(): HttpHeaders {
    const token = sessionStorage.getItem('elfaro_access_token');
    return new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
  }

  listar() {
    return this.http.get<ListaUsuariosRespuesta>(`${this.base}/`, { headers: this.headers() });
  }

  cambiarEstado(id: number, activo: boolean) {
    return this.http.patch<{ status: string; message: string; usuario: { id: number; activo: boolean } }>(
      `${this.base}/${id}/estado`, { activo }, { headers: this.headers() }
    );
  }
}
