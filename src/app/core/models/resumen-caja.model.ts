export interface ResumenCajaResponse {
  status: 'ok';
  fecha: string;
  moneda: 'MXN';
  ingresos: {
    efectivo: number;
    tarjeta: number;
    transferencia: number;
    total: number;
    numero_pagos: number;
  };
  egresos: {
    reembolsos_efectivo: number;
    numero_reembolsos: number;
  };
  ventas_web: {
    pedidos_completados: number;
    total_simulado: number;
    total_general_registrado: number;
  };
  resultado: {
    movimiento_neto_efectivo: number;
  };
}
