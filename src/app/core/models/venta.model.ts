export interface ProductoPOS {
  producto_id: number;
  clave: string;
  nombre: string;
  precio: number;
  existencia: number;
  reservado: number;
  disponible: number;
  activo: boolean;
  imagen_url: string | null;
}
export interface RenglonCarrito { producto: ProductoPOS; cantidad: number; }
export interface VentaResumen {
  id: number; folio: string | null; canal: string; estado: string;
  total: number; subtotal: number; descuento: number;
  cajero: string | null; fecha_venta: string | null; total_renglones: number;
}
export interface VentaDetalle extends VentaResumen {
  cajero_apellidos: string | null; fecha_confirmacion: string | null;
  observaciones: string | null; total_pagos_aprobados: number;
  detalles: Array<{id:number; producto_id:number; clave:string; producto:string; unidad:string; cantidad:number; precio_unitario:number; subtotal:number}>;
  pagos: Array<{id:number; metodo:string; estado:string; monto:number; referencia:string|null; fecha_pago:string|null}>;
}
export interface HistorialVentasResponse { status:string; total:number; pagina:number; limite:number; total_paginas:number; ventas:VentaResumen[]; }
export interface VentaRegistradaResponse { status:string; message:string; venta:{id:number; folio:string; total:number; efectivo_recibido:number; cambio:number; estado:string; productos:Array<{producto_id:number; nombre:string; cantidad:number; precio_unitario:number; subtotal:number}>}; }
