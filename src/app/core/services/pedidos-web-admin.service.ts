import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from './auth';

@Injectable({ providedIn: 'root' })
export class PedidosWebAdminService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly base = 'http://127.0.0.1:5000/api/pedidos-web-admin';

  completar(id: number) {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${this.auth.obtenerToken() ?? ''}`
    });
    return this.http.post<{
      status: string;
      message: string;
      pedido: { id: number; folio: string; estado: string; pago_simulado: boolean };
    }>(`${this.base}/${id}/completar`, {}, { headers });
  }
}
