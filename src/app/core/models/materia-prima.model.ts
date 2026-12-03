export interface MateriaPrima {
  id: number;
  nombre: string;
  unidad_id: number;
  unidad_nombre: string;
  unidad: string;
  costo_referencia: number;
  activo: boolean;
  existencia: number;
  reservado: number;
  disponible: number;
}

export interface CatalogoMateriasPrimasResponse {
  status: string;
  total: number;
  total_activos: number;
  total_sin_existencia: number;
  materias_primas: MateriaPrima[];
}

export interface EntradaMateriaPrimaRequest {
  insumo_id: number;
  cantidad: string;
  observaciones: string;
}

export interface MovimientoEntradaMateriaPrima {
  id: number;
  insumo_id: number;
  insumo: string;
  unidad: string;
  cantidad: number;
  saldo_anterior: number;
  saldo_nuevo: number;
  usuario_id: number;
}

export interface EntradaMateriaPrimaResponse {
  status: string;
  message: string;
  movimiento: MovimientoEntradaMateriaPrima;
}

// Historial de movimientos auditables de materias primas.
export type TipoMovimientoInsumo = 'entrada' | 'salida' | 'ajuste';

export interface MovimientoInsumo {
  id: number;
  insumo_id: number;
  insumo: string;
  unidad: string;
  tipo_movimiento: TipoMovimientoInsumo;
  motivo: string;
  cantidad: number;
  saldo_anterior: number;
  saldo_nuevo: number;
  lote_id: number | null;
  usuario_id: number | null;
  responsable: string | null;
  referencia_tipo: string | null;
  referencia_id: number | null;
  observaciones: string | null;
  fecha_movimiento: string;
}

export interface HistorialMovimientosInsumosResponse {
  status: string;
  total: number;
  pagina: number;
  limite: number;
  total_paginas: number;
  movimientos: MovimientoInsumo[];
}

export interface FiltrosMovimientosInsumos {
  tipo?: TipoMovimientoInsumo | '';
  insumo_id?: number | null;
  pagina?: number;
  limite?: number;
}

// Alertas de reabastecimiento y configuración de límites.
export type EstadoAbastecimiento = 'sin_configurar' | 'sin_existencia' | 'reabastecer' | 'suficiente';

export interface AlertaAbastecimiento {
  insumo_id: number;
  nombre: string;
  unidad: string;
  existencia: number;
  reservado: number;
  disponible: number;
  stock_minimo: number | null;
  stock_maximo: number | null;
  compra_sugerida: number | null;
  estado: EstadoAbastecimiento;
}

export interface ResumenAlertasAbastecimiento {
  total_insumos: number;
  suficientes: number;
  reabastecer: number;
  sin_existencia: number;
  sin_configurar: number;
}

export interface AlertasAbastecimientoResponse {
  status: string;
  resumen: ResumenAlertasAbastecimiento;
  alertas: AlertaAbastecimiento[];
}

export interface GuardarLimitesResponse {
  status: string;
  message: string;
  accion: 'creado' | 'actualizado';
  limite: {
    id: number;
    insumo_id: number;
    insumo: string;
    stock_minimo: number;
    stock_maximo: number;
    activo: boolean;
  };
}

// Propuesta estimada de compra, solo lectura (no crea compras).
export interface LineaPropuestaCompra {
  insumo_id: number;
  nombre: string;
  unidad: string;
  existencia: number;
  reservado: number;
  disponible: number;
  stock_minimo: number;
  stock_maximo: number;
  cantidad_sugerida: number;
  costo_unitario: number | null;
  subtotal_estimado: number | null;
  estado: 'sin_existencia' | 'reabastecer';
}

export interface PropuestaCompraResponse {
  status: string;
  total_insumos: number;
  total_estimado: number;
  sin_costo_referencia: number;
  estimacion_completa: boolean;
  moneda: string;
  propuesta: LineaPropuestaCompra[];
  mensaje: string;
}
