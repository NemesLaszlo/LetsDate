import { inject } from '@angular/core';
import {
  CanActivateFn,
  CanDeactivateFn,
  NavigationError,
  RedirectCommand,
  Router,
  UrlTree,
} from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AccountApi, SignedInUser } from '../api/account-api';
import { homePath } from './app-info';
import { Permission } from './permissions';
import { Session } from './session';

/** The error page, without changing the address, so that a reload tries the same page again. */
function serverErrorPage(router: Router, url: string): RedirectCommand {
  return new RedirectCommand(
    router.createUrlTree(['/server-error'], { queryParams: { returnUrl: url } }),
    { skipLocationChange: true },
  );
}

/** For a page whose code could not be loaded: no connection, or a new version replaced the files. */
export function showServerError(error: NavigationError): RedirectCommand {
  return serverErrorPage(inject(Router), error.url);
}

type Decision = (
  user: SignedInUser | null,
  router: Router,
  url: string,
) => boolean | UrlTree | RedirectCommand;

/** Waits for the user. When the server does not answer, the error page is shown and the address stays. */
export function withUser(decide: Decision): CanActivateFn {
  return async (_route, state) => {
    const router = inject(Router);
    try {
      return decide(await inject(Session).load(), router, state.url);
    } catch {
      return serverErrorPage(router, state.url);
    }
  };
}

export const signedInGuard: CanActivateFn = withUser(
  (user, router, url) =>
    !!user || router.createUrlTree(['/sign-in'], { queryParams: queryFor(url) }),
);

/** For the sign-in and the registration page. */
export const signedOutGuard: CanActivateFn = withUser(
  (user, router) => !user || router.createUrlTree([homePath]),
);

/** Registration can be closed, and it is while there is no administrator yet. */
export const registrationGuard: CanActivateFn = async () => {
  const api = inject(AccountApi);
  const router = inject(Router);
  try {
    const { registrationOpen, setupNeeded } = await firstValueFrom(api.options());
    return (registrationOpen && !setupNeeded) || router.createUrlTree(['/sign-in']);
  } catch {
    // The sign-in page asks for the same and shows what is wrong.
    return router.createUrlTree(['/sign-in']);
  }
};

/** "You may not open this", without changing the address. */
export function forbiddenPage(router: Router): RedirectCommand {
  return new RedirectCommand(router.createUrlTree(['/forbidden']), { skipLocationChange: true });
}

/** Only decides what is shown: the server checks the permission again for everything that the page asks for. */
export function permissionGuard(permission: Permission): CanActivateFn {
  return withUser(
    (user, router) => !!user?.permissions.includes(permission) || forbiddenPage(router),
  );
}

/** A page that may ask before it is left, for example because of unsaved changes. */
export interface CanLeave {
  canLeave(): boolean | Promise<boolean>;
}

export const canLeaveGuard: CanDeactivateFn<CanLeave> = (page) => page.canLeave();

function queryFor(url: string) {
  return url === '/' || url === homePath ? {} : { returnUrl: url };
}
