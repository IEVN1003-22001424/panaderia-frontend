export type EstadoRecepcion = 'borrador' | 'confirmada' | 'cancelada';

export interface RecepcionResumen {
  id: number;
  compra_id: number;
  proveedor: string;
  estado_compra: string;
  usuario_id: number | null;
  responsable: string | null;
  responsable_apellidos: string | null;
  fecha_recepcion: string | null;
  estado: EstadoRecepcion;
  observaciones: string | null;
  total_renglones: number;
}

export interface RecepcionLinea {
  id: number;
  compra_detalle_id: number;
  insumo_id: number;
  insumo: string;
  unidad: string;
  cantidad_solicitada: number;
  precio_unitario_estimado: number;
  cantidad_recibida: number;
  costo_unitario_real: number;
  subtotal_real: number;
}

export interface RecepcionDetalle extends RecepcionResumen {
  proveedor_id: number;
  proveedor_contacto: string | null;
  proveedor_telefono: string | null;
  total_real: number;
  moneda: string;
  detalles: RecepcionLinea[];
}

export interface RecepcionesResponse {
  status: string;
  total: number;
  pagina: number;
  limite: number;
  total_paginas: number;
  recepciones: RecepcionResumen[];
}

export interface RecepcionDetalleResponse {
  status: string;
  recepcion: RecepcionDetalle;
}


// Paso 24: consulta exacta de cantidades aún pendientes por renglón.
export interface PendienteCompraLinea {
  compra_detalle_id: number;
  insumo_id: number;
  insumo: string;
  unidad: string;
  cantidad_solicitada: number;
  cantidad_recibida: number;
  cantidad_pendiente: number;
  precio_unitario: number;
}
export interface PendientesCompraResponse {
  status: string;
  compra: {
    id: number;
    estado: string;
    proveedor: string;
    lineas: PendienteCompraLinea[];
  };
}
export interface ConfirmarRecepcionRequest {
  observaciones: string;
  detalles: {
    compra_detalle_id: number;
    cantidad_recibida: string;
    costo_unitario_real: string;
  }[];
}
export interface ConfirmarRecepcionResponse {
  status: string;
  message: string;
  recepcion: {
    id: number;
    compra_id: number;
    estado: string;
    estado_compra: string;
    usuario_id: number;
    total_renglones: number;
    movimientos_ids: number[];
  };
}
