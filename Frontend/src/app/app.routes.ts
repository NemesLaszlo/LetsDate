import { Routes } from '@angular/router';
import {
  canLeaveGuard,
  incompleteProfileGuard,
  memberGuard,
  moderatorGuard,
  registrationGuard,
  signedOutGuard,
} from './core/guards';
import { ServerErrorPage } from './features/errors/server-error-page';
import { AccountLayout } from './layout/account-layout';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'members' },
  {
    path: '',
    // Not loaded later, because the error page must also work without a connection.
    component: AccountLayout,
    children: [
      {
        path: 'sign-in',
        title: 'Sign in',
        canActivate: [signedOutGuard],
        loadComponent: () => import('./features/account/sign-in-page').then((m) => m.SignInPage),
      },
      {
        path: 'register',
        title: 'Create an account',
        canActivate: [signedOutGuard, registrationGuard],
        loadComponent: () => import('./features/account/register-page').then((m) => m.RegisterPage),
      },
      {
        path: 'complete-profile',
        title: 'Complete your profile',
        canActivate: [incompleteProfileGuard],
        loadComponent: () =>
          import('./features/account/complete-profile-page').then((m) => m.CompleteProfilePage),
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
    canActivate: [memberGuard],
    loadComponent: () => import('./layout/shell').then((m) => m.Shell),
    children: [
      {
        path: 'members',
        title: 'Members',
        loadComponent: () => import('./features/members/members-page').then((m) => m.MembersPage),
      },
      {
        path: 'members/:id',
        loadComponent: () => import('./features/members/member-page').then((m) => m.MemberPage),
      },
      {
        path: 'lists',
        title: 'Lists',
        loadComponent: () => import('./features/lists/lists-page').then((m) => m.ListsPage),
      },
      {
        path: 'messages',
        title: 'Messages',
        loadComponent: () =>
          import('./features/messages/messages-page').then((m) => m.MessagesPage),
        children: [
          {
            path: ':conversationId',
            data: { fill: true },
            loadComponent: () =>
              import('./features/messages/conversation-page').then((m) => m.ConversationPage),
          },
        ],
      },
      {
        path: 'profile',
        title: 'Your profile',
        canDeactivate: [canLeaveGuard],
        loadComponent: () => import('./features/profile/profile-page').then((m) => m.ProfilePage),
      },
      {
        path: 'account',
        title: 'Your account',
        loadComponent: () =>
          import('./features/account/own-account-page').then((m) => m.OwnAccountPage),
      },
      {
        path: 'admin',
        title: 'Admin',
        canActivate: [moderatorGuard],
        loadComponent: () => import('./features/admin/admin-page').then((m) => m.AdminPage),
      },
      {
        path: 'not-found',
        title: 'Not found',
        loadComponent: () => import('./features/errors/not-found-page').then((m) => m.NotFoundPage),
      },
      {
        path: '**',
        title: 'Not found',
        loadComponent: () => import('./features/errors/not-found-page').then((m) => m.NotFoundPage),
      },
    ],
  },
];
