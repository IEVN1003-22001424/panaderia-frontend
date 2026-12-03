export interface ReporteVentas {
  status: 'ok';
  moneda: 'MXN';
  desde: string;
  hasta: string;
  resumen: {
    mostrador_cobrado: number;
    web_simulado: number;
    total_comercial: number;
    ventas_mostrador: number;
    pedidos_web_completados: number;
  };
  diario: Array<{
    fecha: string;
    mostrador: number;
    web: number;
    total: number;
    operaciones: number;
  }>;
  productos: Array<{ producto: string; piezas: number; importe: number }>;
  aviso: string;
}
