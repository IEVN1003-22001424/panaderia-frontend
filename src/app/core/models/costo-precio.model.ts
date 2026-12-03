export interface CostoPrecioProducto {
  producto_id: number;
  clave: string;
  nombre: string;
  imagen_url: string | null;
  activo: boolean;
  precio_venta: number;
  receta_id: number | null;
  rendimiento: number | null;
  costo_lote: number | null;
  costo_unitario: number | null;
  ganancia_unitaria: number | null;
  margen_porcentaje: number | null;
  estado_costo: 'calculado' | 'sin_receta' | 'sin_costos';
}
export interface RespuestaCostosPrecios {
  status: string;
  productos: CostoPrecioProducto[];
}
