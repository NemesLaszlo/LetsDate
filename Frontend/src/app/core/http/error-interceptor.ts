import { HttpInterceptorFn } from '@angular/common/http';
import { inject, Injector } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { Session } from '../session';
import { toAppError } from './app-error';

/** Every failed request passes here once: it becomes an `AppError`, and an ended session leads to the sign-in page. */
export const errorInterceptor: HttpInterceptorFn = (request, next) => {
  // Asked for only when needed, because the session itself loads its user with a request.
  const injector = inject(Injector);
  return next(request).pipe(
    catchError((error: unknown) => {
      const appError = toAppError(error);
      if (appError.kind === 'unauthorized') injector.get(Session).ended();
      return throwError(() => appError);
    }),
  );
};
