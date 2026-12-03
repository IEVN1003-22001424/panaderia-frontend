export interface CrearLoteRequest {
  receta_id: number;
  cantidad_planeada: number;
  observaciones: string | null;
}

export interface LoteCreado {
  id: number;
  receta_id: number;
  producto: string;
  cantidad_planeada: number;
  estado: string;
  usuario_id: number;
}

export interface CrearLoteResponse {
  status: string;
  message: string;
  lote: LoteCreado;
}

export interface LoteIniciado {
  id: number;
  producto: string;
  cantidad_planeada: number;
  estado: string;
}

export interface MovimientoInicio {
  insumo_id: number;
  ingrediente: string;
  cantidad_consumida: number;
  saldo_nuevo: number;
}

export interface IniciarLoteResponse {
  status: string;
  message: string;
  lote: LoteIniciado;
  movimientos: MovimientoInicio[];
}

export interface FinalizarLoteRequest {
  cantidad_producida: number;
  cantidad_buena: number;
  merma: number;
  sobrante: number;
  observaciones: string | null;
}

export interface LoteFinalizado {
  id: number;
  producto: string;
  cantidad_planeada: number;
  cantidad_producida: number;
  cantidad_buena: number;
  merma: number;
  sobrante: number;
  estado: 'finalizado';
}

export interface FinalizarLoteResponse {
  status: string;
  message: string;
  lote: LoteFinalizado;
  inventario: {
    producto_id: number;
    entrada: number;
    saldo_anterior: number;
    saldo_nuevo: number;
  };
}


/** Un registro del historial devuelto por Flask. */
export type EstadoLote = 'planeado' | 'en_proceso' | 'finalizado' | 'cancelado';

export interface LoteHistorial {
  id: number;
  receta_id: number;
  producto_id: number;
  producto_clave: string;
  producto: string;
  usuario_id: number;
  responsable: string;
  fecha_produccion: string | null;
  cantidad_planeada: number;
  cantidad_producida: number;
  cantidad_buena: number;
  merma: number;
  sobrante: number;
  estado: EstadoLote;
  observaciones: string | null;
  fecha_inicio: string | null;
  fecha_finalizacion: string | null;
  fecha_registro: string | null;
}

export interface HistorialLotesResponse {
  status: string;
  total: number;
  pagina: number;
  limite: number;
  total_paginas: number;
  lotes: LoteHistorial[];
}

/** Detalle persistido de un lote consultado por ID. */
export interface LoteDetalle {
  id: number;
  receta_id: number;
  producto: string;
  usuario_id: number;
  fecha_produccion: string | null;
  cantidad_planeada: number;
  cantidad_producida: number;
  cantidad_buena: number;
  sobrante: number;
  merma: number;
  estado: EstadoLote;
  observaciones: string | null;
  fecha_inicio: string | null;
  fecha_finalizacion: string | null;
}

export interface ConsultarLoteResponse {
  status: string;
  lote: LoteDetalle;
}


/** Datos de auditoría de un lote devueltos por /trazabilidad. */
export interface LoteTrazabilidad extends LoteDetalle {
  version_receta: number;
  producto_id: number;
  producto_clave: string;
  unidad_producto: string;
  responsable: string;
  responsable_apellidos: string | null;
  fecha_registro: string | null;
}

export interface MovimientoTrazabilidad {
  id: number;
  tipo_articulo: 'insumo' | 'producto';
  insumo_id: number | null;
  producto_id: number | null;
  articulo: string;
  unidad: string;
  tipo_movimiento: 'entrada' | 'salida' | 'ajuste';
  motivo: string;
  cantidad: number;
  saldo_anterior: number;
  saldo_nuevo: number;
  usuario_id: number | null;
  usuario_responsable: string | null;
  referencia_tipo: string | null;
  referencia_id: number | null;
  observaciones: string | null;
  fecha_movimiento: string | null;
}

export interface TrazabilidadResponse {
  status: string;
  lote: LoteTrazabilidad;
  resumen: {
    total_movimientos: number;
    salidas_insumos: number;
    entradas_productos: number;
  };
  movimientos: MovimientoTrazabilidad[];
}
