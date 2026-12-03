export type EstadoCompra = 'borrador' | 'pendiente' | 'parcial' | 'recibida' | 'cancelada';

export interface OrdenCompraResumen {
  id: number;
  proveedor_id: number;
  proveedor: string;
  usuario_id: number | null;
  responsable: string | null;
  fecha_orden: string | null;
  estado: string;
  total_estimado: number;
  observaciones: string | null;
  fecha_registro: string | null;
  total_ingredientes: number;
}

export interface OrdenCompraDetalleLinea {
  id: number;
  insumo_id: number;
  insumo: string;
  unidad: string;
  cantidad_solicitada: number;
  precio_unitario: number;
  subtotal_estimado: number;
}

export interface OrdenCompraDetalle extends OrdenCompraResumen {
  proveedor_contacto: string | null;
  proveedor_telefono: string | null;
  proveedor_correo: string | null;
  moneda: string;
  detalles: OrdenCompraDetalleLinea[];
}

export interface OrdenesCompraResponse {
  status: string;
  total: number;
  pagina: number;
  limite: number;
  total_paginas: number;
  ordenes: OrdenCompraResumen[];
}

export interface OrdenCompraDetalleResponse {
  status: string;
  compra: OrdenCompraDetalle;
}

// Contrato de creación de orden (POST /api/compras/).
export interface NuevaOrdenCompraLinea {
  insumo_id: number;
  cantidad_solicitada: string;
  precio_unitario: string;
}
export interface NuevaOrdenCompraRequest {
  proveedor_id: number;
  observaciones: string;
  detalles: NuevaOrdenCompraLinea[];
}
export interface CrearOrdenCompraResponse {
  status: string;
  message: string;
  compra: { id: number; estado: string; total_estimado: number };
}
