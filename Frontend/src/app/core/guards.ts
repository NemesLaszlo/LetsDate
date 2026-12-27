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
import { AccountApi } from '../api/account-api';
import { SignedInUser } from '../api/models';
import { canModerate, Session } from './session';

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
function withUser(decide: Decision): CanActivateFn {
  return async (_route, state) => {
    const router = inject(Router);
    try {
      return decide(await inject(Session).load(), router, state.url);
    } catch {
      return serverErrorPage(router, state.url);
    }
  };
}

/** For members with a complete profile. */
export const memberGuard: CanActivateFn = withUser((user, router, url) => {
  if (!user) return router.createUrlTree(['/sign-in'], { queryParams: queryFor(url) });
  return user.profileComplete || router.createUrlTree(['/complete-profile']);
});

/** For the sign-in and the registration page. */
export const signedOutGuard: CanActivateFn = withUser(
  (user, router) => !user || router.createUrlTree(['/members']),
);

/** For somebody who signed in with a provider and has no profile yet. */
export const incompleteProfileGuard: CanActivateFn = withUser((user, router) => {
  if (!user) return router.createUrlTree(['/sign-in']);
  return !user.profileComplete || router.createUrlTree(['/members']);
});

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

/** For the admin page. Everybody else gets the same answer as for an address that does not exist. */
export const moderatorGuard: CanActivateFn = withUser(
  (user, router) =>
    canModerate(user) ||
    new RedirectCommand(router.createUrlTree(['/not-found']), { skipLocationChange: true }),
);

/** A page that may ask before it is left, for example because of unsaved changes. */
export interface CanLeave {
  canLeave(): boolean | Promise<boolean>;
}

export const canLeaveGuard: CanDeactivateFn<CanLeave> = (page) => page.canLeave();

function queryFor(url: string) {
  return url === '/' || url === '/members' ? {} : { returnUrl: url };
}
