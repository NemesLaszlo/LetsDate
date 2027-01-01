import { Routes } from '@angular/router';
import { registrationGuard, signedOutGuard } from '../../core/guards';

// These two lists are part of the first download, because the router needs them to decide where an address belongs. The
// pages themselves are loaded when they are opened.

/** The pages before the application. */
export const signedOutRoutes: Routes = [
  {
    path: 'sign-in',
    title: 'Sign in',
    canActivate: [signedOutGuard],
    loadComponent: () => import('./sign-in-page').then((m) => m.SignInPage),
  },
  {
    path: 'register',
    title: 'Create an account',
    canActivate: [signedOutGuard, registrationGuard],
    loadComponent: () => import('./register-page').then((m) => m.RegisterPage),
  },
];

/** Below /account. */
export const accountRoutes: Routes = [
  {
    path: '',
    title: 'Your account',
    loadComponent: () => import('./own-account-page').then((m) => m.OwnAccountPage),
  },
];
