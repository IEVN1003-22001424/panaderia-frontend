
export interface RecetaResumen {
  id: number;
  producto_id: number;
  clave: string;
  producto: string;
  unidad: string;
  version: number;
  rendimiento: number;
  gastos_indirectos: number;
  observaciones: string | null;
}

export interface IngredienteReceta {
  insumo_id: number;
  ingrediente: string;
  cantidad: number;
  unidad: string;
  costo_unitario: number;
  costo_total: number;
}

export interface RecetaDetalle {
  id: number;
  clave: string;
  producto: string;
  unidad: string;
  version: number;
  rendimiento: number;
  gastos_indirectos: number;
  ingredientes: IngredienteReceta[];
}

export interface RecetasResponse {
  status: string;
  total: number;
  recetas: RecetaResumen[];
}

export interface RecetaDetalleResponse {
  status: string;
  receta: RecetaDetalle;
}
