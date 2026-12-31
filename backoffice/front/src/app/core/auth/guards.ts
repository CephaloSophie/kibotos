import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { AuthService } from './auth.service';
import type { Permission } from './permission.enum';

export const signedIn: CanActivateFn = (_route, state) => {
  if (inject(AuthService).staff()) return true;
  return inject(Router).createUrlTree(['/login'], { queryParams: state.url === '/' ? {} : { suite: state.url } });
};

/** Le serveur refuse de toute façon ; la garde évite d'ouvrir une page vide. */
export const allowed = (permission: Permission): CanActivateFn => () =>
  inject(AuthService).can(permission) || inject(Router).createUrlTree(['/home']);
