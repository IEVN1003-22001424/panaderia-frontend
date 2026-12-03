export interface Proveedor {
  id: number;
  nombre: string;
  contacto: string | null;
  telefono: string | null;
  correo: string | null;
  direccion: string | null;
  activo: boolean;
  fecha_registro?: string | null;
}

export interface ProveedoresRespuesta {
  status: 'ok' | 'error';
  total: number;
  total_activos: number;
  total_inactivos: number;
  proveedores: Proveedor[];
}

export interface NuevoProveedor {
  nombre: string;
  contacto: string;
  telefono: string;
  correo: string;
  direccion: string;
}

export interface RegistroProveedorRespuesta {
  status: 'ok' | 'error';
  message: string;
  proveedor: Proveedor;
}
