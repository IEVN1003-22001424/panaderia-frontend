
import { adminGuard } from './core/guards/admin-guard';
import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./layouts/public-layout/public-layout')
        .then(m => m.PublicLayout),

    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./features/tienda/tienda')
            .then(m => m.Tienda)
      },
      {
        path: 'carrito',
        loadComponent: () =>
          import('./features/carrito/carrito')
            .then(m => m.Carrito)
      },
      {
        path: 'login',
        loadComponent: () =>
          import('./features/login/login')
            .then(m => m.Login)
      },
      {
        path: 'checkout',
        loadComponent: () =>
          import('./features/checkout/checkout')
            .then(m => m.Checkout)
      },
      {
        path: 'cuenta',
        loadComponent: () =>
          import('./features/cuenta/cuenta')
            .then(m => m.Cuenta)
      }
    ]
  },

  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./layouts/admin-layout/admin-layout')
        .then(m => m.AdminLayout),

    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'dashboard'
      },
      {
        path: 'dashboard',
        title: 'Dashboard | El Faro',
        loadComponent: () =>
          import('./features/dashboard/dashboard')
            .then(m => m.Dashboard)
      },
      {
        path: 'productos',
        title: 'Productos | El Faro',
        loadComponent: () =>
          import('./features/productos/productos')
            .then(m => m.Productos)
      },
      {
        path: 'materias-primas',
        title: 'Materias primas | El Faro',
        loadComponent: () =>
          import('./features/materias-primas/materias-primas')
            .then(m => m.MateriasPrimas)
      },
      {
        path: 'recetas',
        title: 'Recetas | El Faro',
        loadComponent: () =>
          import('./features/recetas/recetas')
            .then(m => m.Recetas)
      },
      {
        path: 'produccion',
        title: 'Producción | El Faro',
        loadComponent: () =>
          import('./features/produccion/produccion')
            .then(m => m.Produccion)
      },
      {
        path: 'inventarios',
        title: 'Inventarios | El Faro',
        loadComponent: () =>
          import('./features/inventarios/inventarios')
            .then(m => m.Inventarios)
      },
      {
        path: 'compras',
        title: 'Compras | El Faro',
        loadComponent: () =>
          import('./features/compras/compras')
            .then(m => m.Compras)
      },
      {
        path: 'abastecimiento',
        title: 'Abastecimiento | El Faro',
        loadComponent: () =>
          import('./features/abastecimiento/abastecimiento')
            .then(m => m.Abastecimiento)
      },
      {
        path: 'costos-precios',
        title: 'Costos y precios | El Faro',
        loadComponent: () =>
          import('./features/costos-precios/costos-precios')
            .then(m => m.CostosPrecios)
      },
      {
        path: 'punto-venta',
        title: 'Punto de venta | El Faro',
        loadComponent: () =>
          import('./features/punto-venta/punto-venta')
            .then(m => m.PuntoVenta)
      },
      {
        path: 'reportes',
        title: 'Reportes | El Faro',
        loadComponent: () =>
          import('./features/reportes/reportes')
            .then(m => m.Reportes)
      },
      {
        path: 'usuarios',
        title: 'Usuarios | El Faro',
        loadComponent: () =>
          import('./features/usuarios/usuarios')
            .then(m => m.Usuarios)
      },
      {
      path: 'proveedores',
      title: 'Proveedores | El Faro',
      loadComponent: () =>
        import('./features/proveedores/proveedores')
          .then(m => m.Proveedores)
      },
      {
        path: 'cortes-caja',
        title: 'Corte',
        loadComponent: () => import('./features/cortes-caja/cortes-caja')
          .then(m => m.CortesCaja)
      },
    ]
  },

  {
    path: '**',
    redirectTo: ''
  }
];
