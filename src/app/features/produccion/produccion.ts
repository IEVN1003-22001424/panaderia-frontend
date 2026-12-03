import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, of, switchMap, catchError, finalize } from 'rxjs';

import { RecetasService } from '../../core/services/recetas';
import { InventariosService } from '../../core/services/inventarios';
import { ProduccionService } from '../../core/services/produccion';
import { RecetaResumen, RecetaDetalle } from '../../core/models/receta.model';
import { InventarioInsumo } from '../../core/models/inventario.model';
import { LoteCreado, IniciarLoteResponse, FinalizarLoteResponse, LoteHistorial, EstadoLote, TrazabilidadResponse } from '../../core/models/produccion.model';

@Component({
  selector: 'app-produccion',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './produccion.html',
  styleUrl: './produccion.css'
})
export class Produccion implements OnInit {
  private recetasService = inject(RecetasService);
  private inventariosService = inject(InventariosService);
  private produccionService = inject(ProduccionService);

  recetas = signal<RecetaResumen[]>([]);
  recetaSeleccionada = signal<RecetaDetalle | null>(null);
  recetaId = signal<number | null>(null);
  cantidadPlaneada = signal(100);

  cargandoRecetas = signal(true);
  cargandoDetalle = signal(false);
  error = signal('');

  inventariosInsumos = signal<InventarioInsumo[]>([]);
  cargandoInventario = signal(false);
  inventarioConsultado = signal(false);
  errorInventario = signal('');

  guardandoLote = signal(false);
  errorLote = signal('');
  loteGuardado = signal<LoteCreado | null>(null);
  observacionesLote = '';

  iniciandoLote = signal(false);
  confirmarInicio = signal(false);
  errorInicio = signal('');
  loteIniciado = signal<IniciarLoteResponse['lote'] | null>(null);

  // Resultados capturados al cerrar el lote (unidades enteras).
  cantidadProducida = 0;
  cantidadBuena = 0;
  mermaCierre = 0;
  sobranteCierre = 0;
  observacionesCierre = '';
  finalizandoLote = signal(false);
  confirmarFinalizacion = signal(false);
  errorFinalizacion = signal('');
  loteFinalizado = signal<FinalizarLoteResponse | null>(null);


  // Historial de lotes. Se consulta en MySQL a través de Flask.
  lotesHistorial = signal<LoteHistorial[]>([]);
  estadoHistorial = signal<EstadoLote | ''>('');
  paginaHistorial = signal(1);
  totalLotes = signal(0);
  totalPaginasHistorial = signal(0);
  cargandoHistorial = signal(false);
  errorHistorial = signal('');
  readonly limiteHistorial = 10;
  private solicitudHistorial = 0;

  // Recuperación segura de un lote existente, sin crear uno nuevo.
  recuperandoLote = signal(false);
  errorRecuperacion = signal('');
  loteRecuperadoId = signal<number | null>(null);

  // Consulta de trazabilidad: solo lectura, no altera inventarios.
  detalleTrazabilidad = signal<TrazabilidadResponse | null>(null);
  abriendoDetalle = signal(false);
  errorDetalle = signal('');
  loteDetalleId = signal<number | null>(null);
  private solicitudDetalle = 0;

  private seleccionReceta$ = new Subject<number | null>();

  lotesEquivalentes = computed(() => {
    const receta = this.recetaSeleccionada();
    return receta && receta.rendimiento > 0
      ? this.cantidadPlaneada() / receta.rendimiento
      : 0;
  });

  ingredientesCalculados = computed(() => {
    const receta = this.recetaSeleccionada();
    const factor = this.lotesEquivalentes();
    const inventarios = this.inventariosInsumos();
    const inventarioListo = this.inventarioConsultado();

    if (!receta) return [];

    return receta.ingredientes.map(ingrediente => {
      const cantidadNecesaria = ingrediente.cantidad * factor;
      const inventario = inventarios.find(
        item => item.insumo_id === ingrediente.insumo_id
      );
      const disponible = inventario?.disponible ?? 0;
      const faltante = Math.max(0, cantidadNecesaria - disponible);

      const estado = !inventarioListo || !inventario
        ? 'sin_datos'
        : cantidadNecesaria <= 0
          ? 'sin_cantidad'
          : faltante <= 0.000001
            ? 'suficiente'
            : 'insuficiente';

      return {
        ...ingrediente,
        cantidadNecesaria,
        costoEstimado: cantidadNecesaria * ingrediente.costo_unitario,
        disponible,
        faltante,
        estado
      };
    });
  });

  costoIngredientes = computed(() =>
    this.ingredientesCalculados().reduce(
      (total, item) => total + item.costoEstimado, 0
    )
  );

  gastosIndirectos = computed(() => {
    const receta = this.recetaSeleccionada();
    return receta ? receta.gastos_indirectos * this.lotesEquivalentes() : 0;
  });

  costoTotal = computed(() => this.costoIngredientes() + this.gastosIndirectos());

  costoUnitario = computed(() =>
    this.cantidadPlaneada() > 0
      ? this.costoTotal() / this.cantidadPlaneada()
      : 0
  );

  insumosInsuficientes = computed(() =>
    this.ingredientesCalculados().filter(item => item.estado === 'insuficiente')
  );

  puedeProducir = computed(() => {
    if (!this.recetaSeleccionada() || !this.inventarioConsultado()) return false;
    if (this.cantidadPlaneada() <= 0) return false;
    const ingredientes = this.ingredientesCalculados();
    return ingredientes.length > 0 &&
      ingredientes.every(item => item.estado === 'suficiente');
  });

  ngOnInit(): void {
    this.seleccionReceta$.pipe(
      switchMap(id => {
        if (id === null) return of(null);
        this.cargandoDetalle.set(true);
        return this.recetasService.obtenerDetalle(id).pipe(
          catchError(err => {
            console.error('Error al obtener receta:', err);
            this.error.set('No se pudo cargar la receta.');
            return of(null);
          })
        );
      })
    ).subscribe(respuesta => {
      this.cargandoDetalle.set(false);
      if (respuesta) {
        this.recetaSeleccionada.set(respuesta.receta);
        this.cantidadPlaneada.set(respuesta.receta.rendimiento);
      }
    });

    this.cargarRecetas();
    this.cargarInventario();
    this.cargarHistorial();
  }

  cargarRecetas(): void {
    this.cargandoRecetas.set(true);
    this.error.set('');

    this.recetasService.obtenerRecetas().pipe(
      finalize(() => this.cargandoRecetas.set(false))
    ).subscribe({
      next: respuesta => {
        this.recetas.set(respuesta.recetas ?? []);
        if (this.recetas().length > 0 && !this.recuperandoLote() && !this.loteGuardado()) {
          this.seleccionarReceta(this.recetas()[0].id);
        }
      },
      error: err => {
        console.error('Error al obtener recetas:', err);
        this.error.set('No se pudo consultar el catálogo de recetas.');
      }
    });
  }

  seleccionarReceta(id: number): void {
    if (this.guardandoLote() || this.iniciandoLote() || this.finalizandoLote() || this.recuperandoLote() || this.loteGuardado()) return;
    if (!Number.isInteger(id) || id <= 0) return;

    this.loteGuardado.set(null);
    this.errorLote.set('');
    this.error.set('');
    this.recetaSeleccionada.set(null);
    this.recetaId.set(id);
    this.seleccionReceta$.next(id);
  }

  actualizarCantidad(valor: number | string): void {
    if (this.guardandoLote() || this.iniciandoLote() || this.finalizandoLote() || this.recuperandoLote() || this.loteGuardado()) return;
    this.loteGuardado.set(null);
    this.errorLote.set('');
    const cantidad = Number(valor);
    this.cantidadPlaneada.set(
      Number.isFinite(cantidad) ? Math.max(0, Math.floor(cantidad)) : 0
    );
  }

  cargarInventario(): void {
    this.cargandoInventario.set(true);
    this.inventarioConsultado.set(false);
    this.errorInventario.set('');

    this.inventariosService.obtenerInventarioInsumos().pipe(
      finalize(() => this.cargandoInventario.set(false))
    ).subscribe({
      next: respuesta => {
        this.inventariosInsumos.set(respuesta.inventarios ?? []);
        this.inventarioConsultado.set(true);
      },
      error: err => {
        console.error('Error al consultar inventario:', err);
        this.inventariosInsumos.set([]);
        this.errorInventario.set('No se pudieron consultar las existencias.');
      }
    });
  }

  nuevaPlaneacion(): void {
    if (this.guardandoLote() || this.iniciandoLote() || this.finalizandoLote() || this.recuperandoLote()) return;
    this.loteRecuperadoId.set(null);
    this.errorRecuperacion.set('');
    this.loteGuardado.set(null);
    this.loteIniciado.set(null);
    this.loteFinalizado.set(null);
    this.confirmarFinalizacion.set(false);
    this.errorFinalizacion.set('');
    this.cantidadProducida = 0;
    this.cantidadBuena = 0;
    this.mermaCierre = 0;
    this.sobranteCierre = 0;
    this.observacionesCierre = '';
    this.confirmarInicio.set(false);
    this.errorInicio.set('');
    this.errorLote.set('');
    this.observacionesLote = '';
    this.cargarInventario();
  }

  solicitarInicio(): void {
    if (!this.loteGuardado() || this.loteIniciado() || this.iniciandoLote()) return;
    this.errorInicio.set('');
    if (!this.puedeProducir() || this.cargandoInventario()) {
      this.errorInicio.set('Revisa las existencias y actualiza el inventario antes de iniciar.');
      return;
    }
    this.confirmarInicio.set(true);
  }

  cancelarInicio(): void {
    if (!this.iniciandoLote()) this.confirmarInicio.set(false);
  }

  iniciarProduccion(): void {
    const lote = this.loteGuardado();
    if (!this.confirmarInicio() || !lote || this.iniciandoLote() || this.loteIniciado()) return;
    if (!this.puedeProducir() || this.cargandoInventario()) {
      this.confirmarInicio.set(false);
      this.errorInicio.set('Inventario no disponible o insuficiente. Actualiza las existencias.');
      return;
    }

    this.iniciandoLote.set(true);
    this.errorInicio.set('');
    this.produccionService.iniciarLote(lote.id).pipe(
      finalize(() => this.iniciandoLote.set(false))
    ).subscribe({
      next: respuesta => {
        this.loteIniciado.set(respuesta.lote);
        this.cargarHistorial();
        this.cantidadProducida = respuesta.lote.cantidad_planeada;
        this.cantidadBuena = respuesta.lote.cantidad_planeada;
        this.mermaCierre = 0;
        this.sobranteCierre = 0;
        this.confirmarInicio.set(false);
        this.cargarInventario();
      },
      error: err => {
        console.error('Error al iniciar producción:', err);
        this.confirmarInicio.set(false);
        if (err.status === 401) {
          this.errorInicio.set('Tu sesión expiró. Inicia sesión nuevamente.');
        } else if (err.status === 403) {
          this.errorInicio.set('No tienes permiso para iniciar producción.');
        } else if (err.status === 409) {
          this.errorInicio.set(err.error?.message || 'El lote ya cambió de estado o hay insumos insuficientes.');
        } else if (err.status === 404) {
          this.errorInicio.set('No se encontró el lote solicitado.');
        } else {
          this.errorInicio.set('No se pudo confirmar el inicio. Consulta el lote en MySQL antes de reintentar: podría haberse iniciado.');
        }
        this.cargarInventario();
      }
    });
  }

  // La confirmación usa el mismo lote iniciado; el servidor valida otra vez.
  solicitarFinalizacion(): void {
    if (!this.loteIniciado() || this.loteFinalizado() || this.finalizandoLote()) return;
    this.errorFinalizacion.set('');

    const valores = [
      this.cantidadProducida, this.cantidadBuena,
      this.mermaCierre, this.sobranteCierre
    ];
    if (valores.some(v => !Number.isInteger(v) || v < 0)) {
      this.errorFinalizacion.set('Todas las cantidades deben ser enteros no negativos.');
      return;
    }
    if (this.cantidadProducida <= 0 || this.cantidadProducida > 1000000) {
      this.errorFinalizacion.set('La cantidad producida debe ser mayor que cero.');
      return;
    }
    if (this.cantidadProducida > this.loteIniciado()!.cantidad_planeada) {
      this.errorFinalizacion.set('No puedes producir más de lo planeado en esta versión.');
      return;
    }
    if (this.cantidadBuena + this.mermaCierre + this.sobranteCierre !== this.cantidadProducida) {
      this.errorFinalizacion.set('Piezas buenas + merma + sobrante deben sumar la cantidad producida.');
      return;
    }
    if (this.observacionesCierre.length > 1000) {
      this.errorFinalizacion.set('Las observaciones no pueden superar 1000 caracteres.');
      return;
    }
    this.confirmarFinalizacion.set(true);
  }

  cancelarFinalizacion(): void {
    if (!this.finalizandoLote()) this.confirmarFinalizacion.set(false);
  }

  finalizarProduccion(): void {
    const lote = this.loteIniciado();
    if (!this.confirmarFinalizacion() || !lote || this.finalizandoLote() || this.loteFinalizado()) return;
    // Verificamos otra vez por si se editaron los campos después de confirmar.
    if (!Number.isInteger(this.cantidadProducida) || this.cantidadProducida <= 0 ||
        this.cantidadProducida > lote.cantidad_planeada ||
        [this.cantidadBuena, this.mermaCierre, this.sobranteCierre].some(
          v => !Number.isInteger(v) || v < 0
        ) ||
        this.cantidadBuena + this.mermaCierre + this.sobranteCierre !== this.cantidadProducida ||
        this.observacionesCierre.length > 1000) {
      this.confirmarFinalizacion.set(false);
      this.errorFinalizacion.set('Revisa nuevamente las cantidades del cierre.');
      return;
    }

    this.finalizandoLote.set(true);
    this.errorFinalizacion.set('');
    this.produccionService.finalizarLote(lote.id, {
      cantidad_producida: this.cantidadProducida,
      cantidad_buena: this.cantidadBuena,
      merma: this.mermaCierre,
      sobrante: this.sobranteCierre,
      observaciones: this.observacionesCierre.trim() || null
    }).pipe(finalize(() => this.finalizandoLote.set(false))).subscribe({
      next: respuesta => {
        this.loteFinalizado.set(respuesta);
        this.cargarHistorial();
        this.confirmarFinalizacion.set(false);
        this.cargarInventario();
      },
      error: err => {
        this.confirmarFinalizacion.set(false);
        if (err.status === 401) {
          this.errorFinalizacion.set('Tu sesión expiró. Vuelve a iniciar sesión.');
        } else if (err.status === 403) {
          this.errorFinalizacion.set('No tienes permisos para finalizar lotes.');
        } else if (err.status === 404) {
          this.errorFinalizacion.set('No se encontró el lote.');
        } else if (err.status === 400 || err.status === 409) {
          this.errorFinalizacion.set(err.error?.message || 'Los datos o el estado del lote no permiten finalizarlo.');
        } else {
          this.errorFinalizacion.set(
            'No se pudo confirmar el cierre. Consulta el lote en MySQL antes de reintentar para evitar confusiones.'
          );
        }
      }
    });
  }

  guardarPlaneacion(): void {
    if (this.guardandoLote() || this.loteGuardado() || this.iniciandoLote()) return;

    const receta = this.recetaSeleccionada();
    const cantidad = this.cantidadPlaneada();

    if (!receta || this.cargandoDetalle()) {
      this.errorLote.set('Espera a que cargue una receta válida.');
      return;
    }
    if (!Number.isInteger(cantidad) || cantidad <= 0 || cantidad > 1000000) {
      this.errorLote.set('Ingresa una cantidad entera entre 1 y 1000000.');
      return;
    }
    if (this.observacionesLote.length > 1000) {
      this.errorLote.set('Las observaciones no pueden superar 1000 caracteres.');
      return;
    }

    this.guardandoLote.set(true);
    this.errorLote.set('');

    this.produccionService.crearLote({
      receta_id: receta.id,
      cantidad_planeada: cantidad,
      observaciones: this.observacionesLote.trim() || null
    }).pipe(
      finalize(() => this.guardandoLote.set(false))
    ).subscribe({
      next: respuesta => {
        this.loteGuardado.set(respuesta.lote);
        this.cambiarEstadoHistorial(this.estadoHistorial());
      },
      error: err => {
        console.error('Error al guardar la planeación:', err);
        if (err.status === 401) {
          this.errorLote.set('Tu sesión expiró. Inicia sesión nuevamente.');
        } else if (err.status === 403) {
          this.errorLote.set('No tienes permisos para registrar producción.');
        } else if (err.status === 404) {
          this.errorLote.set('La receta ya no está disponible.');
        } else {
          this.errorLote.set(
            'No se pudo confirmar el guardado. Antes de reintentar, revisa en MySQL si el lote se registró.'
          );
        }
      }
    });
  }
  /** Recuperar una orden guardada sin repetir consumos de inventario. */
  recuperarLote(loteSeleccionado: LoteHistorial): void {
    if (this.recuperandoLote() || this.guardandoLote() ||
        this.iniciandoLote() || this.finalizandoLote()) return;

    this.errorRecuperacion.set('');

    if (!['planeado', 'en_proceso'].includes(loteSeleccionado.estado)) {
      this.errorRecuperacion.set('Solo pueden recuperarse lotes planeados o en proceso.');
      return;
    }
    if (this.loteGuardado()) {
      this.errorRecuperacion.set(
        'Ya tienes un lote abierto arriba. Pulsa "Crear otra planeación" antes de recuperar otro.'
      );
      return;
    }

    this.recuperandoLote.set(true);
    // Cancela una consulta pendiente del selector para evitar datos cruzados.
    this.seleccionReceta$.next(null);
    this.cargandoDetalle.set(false);

    this.produccionService.consultarLote(loteSeleccionado.id).pipe(
      switchMap(respuesta => {
        const lote = respuesta.lote;
        if (lote.estado !== 'planeado' && lote.estado !== 'en_proceso') {
          throw new Error('El lote cambió de estado. Actualiza el historial.');
        }
        return this.recetasService.obtenerDetalle(lote.receta_id).pipe(
          // Conservamos el lote junto con su receta para verificar su identidad.
          switchMap(detalle => of({ lote, receta: detalle.receta }))
        );
      }),
      finalize(() => this.recuperandoLote.set(false))
    ).subscribe({
      next: ({ lote, receta }) => {
        if (receta.id !== lote.receta_id) {
          this.errorRecuperacion.set('La receta recuperada no coincide con el lote.');
          return;
        }

        this.recetaId.set(lote.receta_id);
        this.recetaSeleccionada.set(receta);
        this.cantidadPlaneada.set(lote.cantidad_planeada);
        this.observacionesLote = lote.observaciones ?? '';
        this.loteGuardado.set({
          id: lote.id,
          receta_id: lote.receta_id,
          producto: lote.producto,
          cantidad_planeada: lote.cantidad_planeada,
          estado: lote.estado,
          usuario_id: lote.usuario_id
        });
        this.loteRecuperadoId.set(lote.id);

        this.loteIniciado.set(lote.estado === 'en_proceso' ? {
          id: lote.id,
          producto: lote.producto,
          cantidad_planeada: lote.cantidad_planeada,
          estado: lote.estado
        } : null);
        this.loteFinalizado.set(null);
        this.confirmarInicio.set(false);
        this.confirmarFinalizacion.set(false);
        this.errorInicio.set('');
        this.errorFinalizacion.set('');
        this.errorLote.set('');
        this.cantidadProducida = lote.cantidad_planeada;
        this.cantidadBuena = lote.cantidad_planeada;
        this.mermaCierre = 0;
        this.sobranteCierre = 0;
        this.observacionesCierre = '';
        this.cargarInventario();
      },
      error: err => {
        console.error('Error al recuperar lote:', err);
        this.errorRecuperacion.set(
          err.status === 401 ? 'Tu sesión expiró. Inicia sesión nuevamente.' :
          err.status === 403 ? 'No tienes permiso para consultar el lote.' :
          err.status === 404 ? 'No se encontró el lote o su receta activa.' :
          err.message?.includes('cambió de estado') ? err.message :
          'No se pudo recuperar el lote. Actualiza el historial e inténtalo nuevamente.'
        );
      }
    });
  }

  verDetalleLote(loteId: number): void {
    if (this.abriendoDetalle()) return;
    if (!Number.isInteger(loteId) || loteId <= 0) return;

    const solicitud = ++this.solicitudDetalle;
    this.loteDetalleId.set(loteId);
    this.detalleTrazabilidad.set(null);
    this.errorDetalle.set('');
    this.abriendoDetalle.set(true);

    this.produccionService.consultarTrazabilidad(loteId).pipe(
      finalize(() => {
        if (solicitud === this.solicitudDetalle) this.abriendoDetalle.set(false);
      })
    ).subscribe({
      next: respuesta => {
        if (solicitud === this.solicitudDetalle) this.detalleTrazabilidad.set(respuesta);
      },
      error: err => {
        if (solicitud !== this.solicitudDetalle) return;
        this.errorDetalle.set(
          err.status === 401 ? 'Tu sesión expiró. Vuelve a iniciar sesión.' :
          err.status === 403 ? 'No tienes permisos para consultar la trazabilidad.' :
          err.status === 404 ? 'El lote ya no existe.' :
          'No se pudieron consultar los movimientos. Comprueba la conexión con Flask.'
        );
      }
    });
  }

  cerrarDetalleLote(): void {
    // Invalidar cualquier respuesta pendiente antes de cerrar.
    ++this.solicitudDetalle;
    this.loteDetalleId.set(null);
    this.detalleTrazabilidad.set(null);
    this.errorDetalle.set('');
    this.abriendoDetalle.set(false);
  }

  cargarHistorial(): void {
    const numeroSolicitud = ++this.solicitudHistorial;
    this.cargandoHistorial.set(true);
    this.errorHistorial.set('');

    this.produccionService.listarLotes(
      this.paginaHistorial(), this.limiteHistorial, this.estadoHistorial()
    ).pipe(
      finalize(() => {
        if (numeroSolicitud === this.solicitudHistorial) {
          this.cargandoHistorial.set(false);
        }
      })
    ).subscribe({
      next: respuesta => {
        if (numeroSolicitud !== this.solicitudHistorial) return;
        this.lotesHistorial.set(respuesta.lotes ?? []);
        this.totalLotes.set(respuesta.total);
        this.totalPaginasHistorial.set(respuesta.total_paginas);
      },
      error: err => {
        if (numeroSolicitud !== this.solicitudHistorial) return;
        console.error('Error al consultar el historial:', err);
        this.lotesHistorial.set([]);
        this.totalLotes.set(0);
        this.totalPaginasHistorial.set(0);
        this.errorHistorial.set(
          err.status === 401 ? 'Tu sesión expiró. Inicia sesión nuevamente.' :
          err.status === 403 ? 'No tienes permisos para consultar el historial.' :
          'No se pudo cargar el historial. Comprueba la conexión con Flask.'
        );
      }
    });
  }

  cambiarEstadoHistorial(valor: string): void {
    if (!['', 'planeado', 'en_proceso', 'finalizado', 'cancelado'].includes(valor)) return;
    this.estadoHistorial.set(valor as EstadoLote | '');
    this.paginaHistorial.set(1);
    this.cargarHistorial();
  }

  cambiarPaginaHistorial(pagina: number): void {
    const maximo = this.totalPaginasHistorial();
    if (this.cargandoHistorial() || pagina < 1 || pagina > maximo) return;
    this.paginaHistorial.set(pagina);
    this.cargarHistorial();
  }

}
