
export interface Usuario {
  id: number;
  nombre: string;
  apellidos: string | null;
  correo: string;
  activo: boolean;
  roles: string[];
}

export interface LoginRequest {
  correo: string;
  password: string;
}

export interface LoginResponse {
  status: string;
  access_token: string;
  token_type: string;
  usuario: Usuario;
}

export interface PerfilResponse {
  status: string;
  usuario: Usuario;
}
