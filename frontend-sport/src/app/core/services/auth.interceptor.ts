import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const token = authService.getToken();

  const authReq = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && authService.getToken()) {
        const url = req.url;
        const isBackgroundCall =
          url.includes('/mes-messages') ||
          url.includes('/notifications') ||
          url.includes('/lu-etudiant') ||
          url.includes('/heartbeat') ||
          url.includes('/reponsesNonLues') ||
          url.includes('/api/inscriptions') ||
          url.includes('/api/messages') ||
          url.includes('/api/mensualites/paiement-scan') ||
          url.includes('/api/mensualites/payer-par-scan') ||
          url.includes('/api/mensualites/mes-mensualites') ||
          url.includes('/api/evenements-culturels');
        if (!isBackgroundCall) {
          const wasAdmin = authService.isAdmin();
          authService.logout();
          router.navigate(wasAdmin ? ['/admin/login'] : ['/auth/login']);
        }
      }
      return throwError(() => error);
    })
  );
};
