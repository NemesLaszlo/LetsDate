import { CanActivateFn } from '@angular/router';
import { homePath } from '../core/app-info';
import { withUser } from '../core/guards';
import { firstOpenPage } from '../layout/areas';

/**
 * For the pages about other members, which need a profile. Without one, people complete it first. Whoever looks
 * after the application can do that without a profile and gets to those pages, where a line offers to complete it.
 */
export const profileGuard: CanActivateFn = withUser((user, router) => {
  if (user?.profileComplete) return true;
  return router.createUrlTree([firstOpenPage(user) ?? '/complete-profile']);
});

/** For the page that asks for the missing profile. */
export const incompleteProfileGuard: CanActivateFn = withUser((user, router) => {
  if (!user) return router.createUrlTree(['/sign-in']);
  return !user.profileComplete || router.createUrlTree([homePath]);
});
