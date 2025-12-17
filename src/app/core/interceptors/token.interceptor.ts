import {HttpErrorResponse, HttpEvent, HttpHandlerFn, HttpInterceptorFn, HttpRequest} from '@angular/common/http';
import {inject} from '@angular/core';
import {Router} from '@angular/router';
import {Observable, throwError} from 'rxjs';
import {catchError, switchMap} from 'rxjs/operators';
import {AuthService} from '../services/auth.service';
import {TokenService} from '../services/token.service';
import {ROUTES} from '../../shared/routes/routes.constants';
import {ToastrService} from 'ngx-toastr';

export const tokenInterceptor: HttpInterceptorFn = (
  request: HttpRequest<any>,
  next: HttpHandlerFn
): Observable<HttpEvent<any>> => {
  const authService = inject(AuthService);
  const tokenService = inject(TokenService);
  const router = inject(Router);
  const toaster = inject(ToastrService);

  const publicRoutes = ['/api/auth'];
  const isPublic = publicRoutes.some(route => request.url.includes(route));
  let isRefreshing = false;

  if (isPublic) {
    return next(request);
  }

  const token = tokenService.getToken();
  const clonedRequest = token
    ? request.clone({setHeaders: {Authorization: `Bearer ${token}`}})
    : request;

  return next(clonedRequest).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && !isRefreshing) {
        isRefreshing = true;
        return authService.refreshToken().pipe(
          switchMap((response) => {
            isRefreshing = false;
            const newToken = response.accessToken;
            tokenService.saveToken(newToken);
            const retryRequest = request.clone({
              setHeaders: {Authorization: `Bearer ${newToken}`},
            });
            return next(retryRequest);
          }),
          catchError((refreshError) => {
            isRefreshing = false;
            authService.clearCookies().subscribe({
              next: () =>
                router.navigateByUrl(ROUTES.AUTH.LOGIN).then(() => {
                  toaster.clear();
                  toaster.info('Veuillez vous reconnecter.');
                }),
            });
            return throwError(() => refreshError);
          })
        );
      }

      return throwError(() => error);
    })
  );
};
