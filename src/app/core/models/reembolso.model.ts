export type EstadoReembolso = 'pendiente' | 'entregado' | 'cancelado';

export interface ReembolsoResumen {
  id: number;
  devolucion_id: number;
  venta_id: number;
  folio: string | null;
  estado_devolucion: string;
  usuario_id: number | null;
  responsable: string | null;
  responsable_apellidos: string | null;
  metodo: 'efectivo' | 'tarjeta' | 'transferencia' | null;
  estado: EstadoReembolso;
  monto: number;
  referencia: string | null;
  observaciones: string | null;
  fecha_registro: string | null;
  fecha_entrega: string | null;
}

export interface ReembolsoDetalle extends ReembolsoResumen {
  canal: string;
  total_venta: number;
  motivo_devolucion: string;
  monto_devolucion: number;
  fecha_solicitud: string | null;
  moneda: string;
}

export interface ReembolsosResponse {
  status: string;
  total: number;
  pagina: number;
  limite: number;
  total_paginas: number;
  reembolsos: ReembolsoResumen[];
}

export interface EntregaReembolsoResponse {
  status: string;
  message: string;
  reembolso: {
    id: number;
    devolucion_id: number;
    venta_id: number;
    estado: 'entregado';
    metodo: 'efectivo';
    monto: number;
    moneda: string;
    usuario_id: number;
    referencia: string | null;
  };
}
