
import { inject } from '@angular/core';
import {
  CanActivateFn,
  Router
} from '@angular/router';

import { catchError, map, of } from 'rxjs';

import { AuthService } from '../services/auth';

export const adminGuard: CanActivateFn = () => {

  const auth = inject(AuthService);
  const router = inject(Router);

  const token = auth.obtenerToken();

  if (!token) {
    return router.createUrlTree(['/login']);
  }

  return auth.restaurarSesion().pipe(
    map(respuesta => {

      const esAdministrador =
        respuesta.usuario.activo &&
        respuesta.usuario.roles.includes(
          'administrador'
        );

      if (esAdministrador) {
        return true;
      }

      return router.createUrlTree(['/']);
    }),

    catchError(() => {
      auth.cerrarSesion();

      return of(
        router.createUrlTree(['/login'])
      );
    })
  );
};
