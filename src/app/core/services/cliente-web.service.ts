import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { catchError, tap, throwError, Observable } from 'rxjs';

export interface ClienteSesion {
  id: number;
  nombre: string;
  correo: string;
}

export type TipoEntrega =
  | 'recoger'
  | 'domicilio'
  | 'regalo';

export type MetodoPago =
  | 'efectivo'
  | 'tarjeta';

export interface PedidoWebConfirmado {
  id: number;
  folio: string;
  total: number;
  estado: string;
  pago_simulado: boolean;
  tipo_entrega: TipoEntrega;
  metodo_pago: MetodoPago;
  ultimos4: string | null;
  referencia_pago: string | null;
}

export interface PedidoWebPayload {
  productos: {
    producto_id: number;
    cantidad: number;
  }[];

  tipo_entrega: TipoEntrega;

  entrega: {
    destinatario_nombre: string | null;
    destinatario_telefono: string | null;
    calle_numero: string | null;
    colonia: string | null;
    codigo_postal: string | null;
    ciudad: string | null;
    referencias: string | null;
    mensaje_regalo: string | null;
  };

  pago: {
    metodo: MetodoPago;
    ultimos4: string | null;
  };
}

@Injectable({
  providedIn: 'root'
})
export class ClienteWebService {

  private readonly http = inject(HttpClient);

  private readonly base =
    'https://panaderia-backend-8h4o.onrender.com/api/clientes-web';

  private readonly tokenKey =
    'elfaro_cliente_token';

  private readonly usuarioKey =
    'elfaro_cliente_usuario';

  readonly token = signal<string>(
    this.obtener(this.tokenKey)
  );

  readonly usuario = signal<ClienteSesion | null>(
    this.leerUsuario()
  );

  private obtener(clave: string): string {
    try {
      return localStorage.getItem(clave) || '';
    } catch {
      return '';
    }
  }

  private leerUsuario(): ClienteSesion | null {
    try {
      const guardado = this.obtener(
        this.usuarioKey
      );

      return guardado
        ? JSON.parse(guardado) as ClienteSesion
        : null;

    } catch {
      return null;
    }
  }

  registro(datos: {
    nombre: string;
    apellidos: string;
    correo: string;
    password: string;
  }) {
    return this.http.post<{
      status: string;
      message: string;
    }>(
      `${this.base}/registro`,
      datos
    );
  }

  login(
    correo: string,
    password: string
  ) {
    return this.http.post<{
      status: string;
      access_token: string;
      usuario: ClienteSesion;
    }>(
      `${this.base}/login`,
      {
        correo,
        password
      }
    ).pipe(
      tap(respuesta => {
        this.iniciarSesion(
          respuesta.access_token,
          respuesta.usuario
        );
      })
    );
  }

  iniciarSesion(
    token: string,
    usuario: ClienteSesion
  ): void {

    this.token.set(token);
    this.usuario.set(usuario);

    try {
      localStorage.setItem(
        this.tokenKey,
        token
      );

      localStorage.setItem(
        this.usuarioKey,
        JSON.stringify(usuario)
      );
    } catch {
      // El servicio seguirá funcionando
      // aunque no exista almacenamiento local.
    }
  }

  guardarToken(token: string): void {
    this.token.set(token);

    try {
      localStorage.setItem(
        this.tokenKey,
        token
      );
    } catch {
      // Sin almacenamiento disponible.
    }
  }

  salir(): void {
    this.token.set('');
    this.usuario.set(null);

    try {
      localStorage.removeItem(
        this.tokenKey
      );

      localStorage.removeItem(
        this.usuarioKey
      );
    } catch {
      // Sin almacenamiento disponible.
    }
  }

  private headers() {
    return {
      Authorization:
        `Bearer ${this.token()}`
    };
  }

  private manejarSesion<T>() {
    return catchError<
      T,
      Observable<never>
    >(
      (error: HttpErrorResponse) => {

        if (
          error.status === 401 ||
          error.status === 403 ||
          error.status === 422
        ) {
          this.salir();
        }

        return throwError(
          () => error
        );
      }
    );
  }

  validarSesion(): void {
    if (!this.token()) {
      return;
    }

    this.misPedidos().subscribe({
      error: () => {}
    });
  }

  pedido(datos: PedidoWebPayload) {
    return this.http.post<{
      status: string;
      pedido: PedidoWebConfirmado;
      message: string;
    }>(
      `${this.base}/pedidos`,
      datos,
      {
        headers: this.headers()
      }
    ).pipe(
      this.manejarSesion()
    );
  }

  misPedidos() {
    return this.http.get<{
      status: string;
      pedidos: {
        id: number;
        folio: string;
        total: number;
        estado: string;
        fecha: string;
      }[];
    }>(
      `${this.base}/mis-pedidos`,
      {
        headers: this.headers()
      }
    ).pipe(
      this.manejarSesion()
    );
  }
}
