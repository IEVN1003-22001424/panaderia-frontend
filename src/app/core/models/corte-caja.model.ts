export interface CorteCaja {
  id: number;
  fecha_corte: string;
  total_ventas: number | null;
  total_devoluciones: number | null;
  total_efectivo: number | null;
  total_tarjeta: number | null;
  total_transferencia: number | null;
  efectivo_esperado: number | null;
  efectivo_contado: number | null;
  diferencia_efectivo: number | null;
  usuario_cierre_id: number | null;
  responsable: string | null;
  responsable_apellidos: string | null;
  observaciones: string | null;
  fecha_registro: string | null;
}

export interface CortesCajaListaResponse {
  status: 'ok';
  pagina: number;
  limite: number;
  total: number;
  total_paginas: number;
  moneda: 'MXN';
  cortes: CorteCaja[];
}

export interface CorteCajaDetalleResponse {
  status: 'ok';
  corte: CorteCaja & { moneda: 'MXN' };
}
