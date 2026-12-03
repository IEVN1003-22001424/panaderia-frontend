export interface DashboardResumen {
  status: string;
  moneda: 'MXN';
  dias: number;
  desde: string;
  hasta: string;
  ventas: {
    mostrador_cobrado: number;
    web_simulado_completado: number;
    total_registrado: number;
    operaciones_mostrador: number;
    pedidos_web_completados: number;
    ticket_promedio: number;
    participacion_web_pct: number;
    pedidos_web_pendientes: number;
    mejor_dia: string;
    venta_mejor_dia: number;
  };
  rentabilidad: {
    utilidad_bruta_estimada_parcial: number;
    ingresos_con_costo: number;
    ingresos_sin_costo: number;
    renglones_sin_costo: number;
    completa: boolean;
  };
  inventario: {
    productos_activos: number;
    productos_agotados: number;
    productos_bajos: number;
    para_reponer: Array<{ producto: string; disponible: number }>;
  };
  serie: Array<{ fecha: string; mostrador: number; web: number }>;
  mas_vendidos: Array<{ producto: string; piezas: number; importe: number }>;
}
