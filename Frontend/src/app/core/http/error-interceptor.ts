import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject, Injector } from '@angular/core';
import { catchError, from, Observable, of, switchMap, throwError } from 'rxjs';
import { Session } from '../session';
import { toAppError } from './app-error';

/** Every failed request passes here once: it becomes an `AppError`, and an ended session leads to the sign-in page. */
export const errorInterceptor: HttpInterceptorFn = (request, next) => {
  // Asked for only when needed, because the session itself loads its user with a request.
  const injector = inject(Injector);
  return next(request).pipe(
    catchError((error: unknown) =>
      withBody(error).pipe(
        switchMap((complete) => {
          const appError = toAppError(complete);
          if (appError.kind === 'unauthorized') injector.get(Session).ended();
          return throwError(() => appError);
        }),
      ),
    ),
  );
};

/** Whoever asks for a file gets an error as a file as well. This reads the JSON in it. */
function withBody(error: unknown): Observable<unknown> {
  if (!(error instanceof HttpErrorResponse && error.error instanceof Blob)) return of(error);
  return from(readJson(error.error).then((body) => copyWith(error, body)));
}

function copyWith({ status, statusText, headers }: HttpErrorResponse, body: unknown) {
  return new HttpErrorResponse({ status, statusText, headers, error: body });
}

async function readJson(file: Blob): Promise<unknown> {
  try {
    return JSON.parse(await file.text());
  } catch {
    // The page of a proxy, or nothing. The status is enough then.
    return null;
  }
}
