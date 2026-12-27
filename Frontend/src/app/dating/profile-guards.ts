import { CanActivateFn } from '@angular/router';
import { homePath } from '../core/app-info';
import { withUser } from '../core/guards';
import { canModerate, isAdministrator } from '../core/session';

/**
 * For the pages about other members, which need a profile. Without one, people complete it first. Administrators and
 * moderators can work without a profile, so they get to their own pages, where a line offers to complete it.
 */
export const profileGuard: CanActivateFn = withUser((user, router) => {
  if (user?.profileComplete) return true;
  if (isAdministrator(user)) return router.createUrlTree(['/admin']);
  if (canModerate(user)) return router.createUrlTree(['/moderation']);
  return router.createUrlTree(['/complete-profile']);
});

/** For the page that asks for the missing profile. */
export const incompleteProfileGuard: CanActivateFn = withUser((user, router) => {
  if (!user) return router.createUrlTree(['/sign-in']);
  return !user.profileComplete || router.createUrlTree([homePath]);
});
