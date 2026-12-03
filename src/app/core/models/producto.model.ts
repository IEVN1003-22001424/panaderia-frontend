export interface Producto {
  id: number;
  clave: string;
  nombre: string;
  descripcion: string | null;
  unidad: string;
  precio: number;
  imagen_url: string | null;
  activo: boolean;
  categoria: string | null;
}

export interface ProductosResponse {
  status: string;
  total: number;
  productos: Producto[];
}
