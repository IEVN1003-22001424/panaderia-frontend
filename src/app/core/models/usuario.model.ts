export interface UsuarioAdmin {
  id: number;
  nombre: string;
  apellidos: string;
  correo: string;
  activo: boolean;
  roles: string[];
  fecha_registro: string | null;
}

export interface ListaUsuariosRespuesta {
  status: string;
  usuarios: UsuarioAdmin[];
}
