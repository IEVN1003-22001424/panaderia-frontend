
import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth';

import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideLayoutDashboard,
  lucidePackage,
  lucideWheat,
  lucideBookOpen,
  lucideFactory,
  lucideBoxes,
  lucideShoppingCart,
  lucidePackageCheck,
  lucideTruck,
  lucideCalculator,
  lucideStore,
  lucideReceipt,
  lucideChartNoAxesCombined,
  lucideUsers,
  lucideLogOut
} from '@ng-icons/lucide';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    NgIcon
  ],
  providers: [
    provideIcons({
      lucideLayoutDashboard,
      lucidePackage,
      lucideWheat,
      lucideBookOpen,
      lucideFactory,
      lucideBoxes,
      lucideShoppingCart,
      lucidePackageCheck,
      lucideTruck,
      lucideCalculator,
      lucideStore,
      lucideReceipt,
      lucideChartNoAxesCombined,
      lucideUsers,
      lucideLogOut
    })
  ],
  templateUrl: './admin-layout.html'
})
export class AdminLayout {
  readonly menuAbierto = signal(false);

  readonly enlaces = [
    { ruta: 'dashboard', nombre: 'Dashboard', icono: 'lucideLayoutDashboard' },
    { ruta: 'productos', nombre: 'Productos', icono: 'lucidePackage' },
    { ruta: 'materias-primas', nombre: 'Materias primas', icono: 'lucideWheat' },
    { ruta: 'recetas', nombre: 'Recetas', icono: 'lucideBookOpen' },
    { ruta: 'produccion', nombre: 'Producción', icono: 'lucideFactory' },
    { ruta: 'inventarios', nombre: 'Inventarios', icono: 'lucideBoxes' },
    { ruta: 'compras', nombre: 'Compras', icono: 'lucideShoppingCart' },
    { ruta: 'abastecimiento', nombre: 'Abastecimiento', icono: 'lucidePackageCheck' },
    { ruta: 'proveedores', nombre: 'Proveedores', icono: 'lucideTruck' },
    { ruta: 'costos-precios', nombre: 'Costos y precios', icono: 'lucideCalculator' },
    { ruta: 'punto-venta', nombre: 'Punto de venta', icono: 'lucideStore' },
    { ruta: 'cortes-caja', nombre: 'Cortes de caja', icono: 'lucideReceipt' },
    { ruta: 'reportes', nombre: 'Reportes', icono: 'lucideChartNoAxesCombined' },
    { ruta: 'usuarios', nombre: 'Usuarios', icono: 'lucideUsers' }
  ];

  private readonly auth = inject(AuthService);

  constructor(private readonly router: Router) {}

  salir(): void {
    // Limpia token y estado reactivo administrativo sin alterar la sesión de clientes.
    this.auth.cerrarSesion();
    void this.router.navigateByUrl('/login');
  }
}
  