export interface PanTienda {
  id: number;
  clave: string;
  nombre: string;
  descripcion: string;
  precio: number;
  unidad: string;
  imagen_url: string | null;
  disponible: number;
}

export interface RenglonTienda {
  producto: PanTienda;
  cantidad: number;
}
export interface CatalogoTiendaResponse {
  status: string;
  productos: PanTienda[];
}
