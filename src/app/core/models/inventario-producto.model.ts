export interface InventarioProducto {
  producto_id: number;
  clave: string;
  nombre: string;
  unidad: string;
  existencia: number;
  reservado: number;
  disponible: number;
  activo: boolean;
}

export interface MovimientoProducto {
  id: number;
  producto_id: number;
  clave: string;
  producto: string;
  unidad: string;
  tipo_movimiento: 'entrada' | 'salida' | 'ajuste';
  motivo: string | null;
  cantidad: number;
  saldo_anterior: number;
  saldo_nuevo: number;
  lote_id: number | null;
  usuario_id: number | null;
  responsable: string | null;
  referencia_tipo: string | null;
  referencia_id: number | null;
  observaciones: string | null;
  fecha_movimiento: string | null;
}

export interface HistorialMovimientosProductosResponse {
  status: string;
  total: number;
  pagina: number;
  limite: number;
  total_paginas: number;
  movimientos: MovimientoProducto[];
}

export interface FiltrosMovimientosProductos {
  pagina?: number;
  limite?: number;
  tipo?: '' | 'entrada' | 'salida' | 'ajuste';
  producto_id?: number | null;
}


export interface SolicitudAjusteProducto {
  saldo_esperado: number;
  nueva_existencia: number;
  motivo: string;
}

export interface RespuestaAjusteProducto {
  status: string;
  message: string;
  ajuste: {
    movimiento_id: number;
    producto_id: number;
    producto: string;
    clave: string;
    saldo_anterior: number;
    saldo_nuevo: number;
    diferencia: number;
    cantidad_movimiento: number;
    tipo_movimiento: 'ajuste';
    motivo: string;
    usuario_id: number;
  };
}
