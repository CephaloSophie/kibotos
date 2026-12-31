import { HttpErrorResponse, type HttpInterceptorFn } from '@angular/common/http';
import { tap } from 'rxjs';

/** Session finie en cours de route : retour à la connexion, puis à la page quittée. */
export const sessionInterceptor: HttpInterceptorFn = (req, next) => next(req).pipe(tap({
  error: (err: unknown) => {
    if (!(err instanceof HttpErrorResponse) || err.status !== 401 || req.url.startsWith('/api/auth/')) return;
    const here = window.location.pathname + window.location.search;
    window.location.assign(`/login?suite=${encodeURIComponent(here)}`);
  },
}));
