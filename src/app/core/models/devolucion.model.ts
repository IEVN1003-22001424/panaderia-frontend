export type EstadoDevolucion = 'pendiente' | 'aprobada' | 'rechazada';
export type DestinoDevolucion = 'merma' | 'inventario';

export interface DevolucionResumen {
  id: number;
  venta_id: number;
  folio: string | null;
  canal: string;
  usuario_id: number | null;
  solicitante: string | null;
  solicitante_apellidos: string | null;
  motivo: string;
  estado: EstadoDevolucion;
  monto_total: number;
  fecha_solicitud: string | null;
  fecha_resolucion: string | null;
  total_renglones: number;
}
export interface DevolucionLinea {
  id: number;
  venta_detalle_id: number;
  producto_id: number;
  clave: string;
  producto: string;
  unidad: string;
  cantidad_vendida: number;
  cantidad: number;
  precio_unitario: number;
  monto: number;
  destino: DestinoDevolucion;
}
export interface DevolucionDetalle extends DevolucionResumen {
  estado_venta: string;
  total_venta: number;
  moneda: string;
  detalles: DevolucionLinea[];
  reembolso_verificado: boolean;
}
export interface DevolucionesResponse {
  status: string;
  total: number;
  pagina: number;
  limite: number;
  total_paginas: number;
  devoluciones: DevolucionResumen[];
}
export interface SolicitudDevolucion {
  venta_id: number;
  motivo: string;
  detalles: Array<{
    venta_detalle_id: number;
    cantidad: number;
    destino: DestinoDevolucion;
  }>;
}
export interface DevolucionCreadaResponse {
  status: string;
  message: string;
  devolucion: { id: number; estado: EstadoDevolucion; monto_total: number };
}
export interface ResolucionDevolucionResponse {
  status: string;
  message: string;
  devolucion: { id: number; estado: EstadoDevolucion; reembolso_realizado?: boolean };
}
