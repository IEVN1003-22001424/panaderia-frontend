export interface InventarioProducto {
  producto_id: number;
  clave: string;
  nombre: string;
  unidad: string;
  existencia: number;
  reservado: number;
  disponible: number;
}

export interface InventariosProductosResponse {
  status: string;
  total: number;
  inventarios: InventarioProducto[];
}

export interface InventarioInsumo {
  insumo_id: number;
  nombre: string;
  unidad: string;
  existencia: number;
  reservado: number;
  disponible: number;
}

export interface InventariosInsumosResponse {
  status: string;
  total: number;
  inventarios: InventarioInsumo[];
}
