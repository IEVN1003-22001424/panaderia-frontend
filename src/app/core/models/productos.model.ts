export interface ProductoAdmin {
  id: number;
  clave: string;
  nombre: string;
  descripcion: string;
  categoria_id: number | null;
  precio: number;
  unidad: string;
  imagen_url: string | null;
  activo: boolean;
  existencia: number;
  reservado: number;
  disponible: number;
}
export interface NuevoProducto {
  clave: string;
  nombre: string;
  descripcion: string;
  categoria_id: number | null;
  precio: number;
  unidad: string;
  imagen_url: string;
}
