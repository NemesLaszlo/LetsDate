import { Routes } from '@angular/router';
import { homePath } from './core/app-info';
import { administratorGuard, moderatorGuard, signedInGuard } from './core/guards';
import { incompleteProfileGuard, profileGuard } from './dating/profile-guards';
import { accountRoutes, signedOutRoutes } from './features/account/routes';
import { ServerErrorPage } from './features/errors/server-error-page';
import { AccountLayout } from './layout/account-layout';

/** Which feature is at which address, and who may go there. The pages of a feature are in its own routes.ts. */
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: homePath },
  {
    path: '',
    // Not loaded later, because the error page must also work without a connection.
    component: AccountLayout,
    children: [
      ...signedOutRoutes,
      {
        path: 'complete-profile',
        title: 'Complete your profile',
        canActivate: [incompleteProfileGuard],
        loadComponent: () =>
          import('./dating/complete-profile-page').then((m) => m.CompleteProfilePage),
      },
      {
        path: 'server-error',
        title: 'Server error',
        component: ServerErrorPage,
      },
    ],
  },
  {
    path: '',
    canActivate: [signedInGuard],
    loadComponent: () => import('./layout/shell').then((m) => m.Shell),
    children: [
      {
        path: 'discover',
        canActivate: [profileGuard],
        loadChildren: () => import('./features/discover/routes'),
      },
      {
        path: 'members',
        canActivate: [profileGuard],
        loadChildren: () => import('./features/members/routes'),
      },
      {
        path: 'likes',
        canActivate: [profileGuard],
        loadChildren: () => import('./features/likes/routes'),
      },
      {
        path: 'messages',
        canActivate: [profileGuard],
        loadChildren: () => import('./features/messages/routes'),
      },
      {
        path: 'profile',
        canActivate: [profileGuard],
        loadChildren: () => import('./features/profile/routes'),
      },
      { path: 'account', children: accountRoutes },
      {
        path: 'moderation',
        canActivate: [moderatorGuard],
        loadChildren: () => import('./features/moderation/routes'),
      },
      {
        path: 'admin',
        canActivate: [administratorGuard],
        loadChildren: () => import('./features/admin/routes'),
      },
      {
        // Also for an address that does not exist
        path: '**',
        title: 'Not found',
        loadComponent: () => import('./features/errors/not-found-page').then((m) => m.NotFoundPage),
      },
    ],
  },
];
