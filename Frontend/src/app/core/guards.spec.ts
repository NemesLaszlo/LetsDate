import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of, throwError } from 'rxjs';
import { AccountApi, SignedInUser, SignInOptions } from '../api/account-api';
import { incompleteProfileGuard, profileGuard } from '../dating/profile-guards';
import { homePath } from './app-info';
import { permissionGuard, registrationGuard, signedInGuard, signedOutGuard } from './guards';
import { AppError } from './http/app-error';

@Component({ template: '' })
class Page {}

const anna: SignedInUser = {
  id: 'm1',
  userName: 'anna',
  email: 'anna@example.com',
  displayName: 'Anna',
  photoUrl: null,
  permissions: ['Public'],
  profileComplete: true,
};
const options: SignInOptions = { methods: ['local'], registrationOpen: true, setupNeeded: false };

/** Opens the address and returns the one where the guards lead to. */
async function open(
  url: string,
  user: SignedInUser | null | AppError,
  offer: Partial<SignInOptions> | AppError = {},
): Promise<string | undefined> {
  const answer = <T>(value: T | AppError) =>
    value instanceof AppError ? throwError(() => value) : of(value);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        { path: 'sign-in', component: Page, canActivate: [signedOutGuard] },
        { path: 'register', component: Page, canActivate: [signedOutGuard, registrationGuard] },
        { path: 'complete-profile', component: Page, canActivate: [incompleteProfileGuard] },
        { path: 'members', component: Page, canActivate: [signedInGuard, profileGuard] },
        { path: homePath.slice(1), component: Page },
        { path: 'account', component: Page, canActivate: [signedInGuard] },
        {
          path: 'moderation/reports',
          component: Page,
          canActivate: [signedInGuard, permissionGuard('Moderator')],
        },
        { path: 'admin/audit', component: Page },
        { path: 'forbidden', component: Page },
        { path: 'server-error', component: Page },
      ]),
      {
        provide: AccountApi,
        useValue: {
          me: () => answer(user),
          options: () => answer(offer instanceof AppError ? offer : { ...options, ...offer }),
        },
      },
    ],
  });
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url);
  return TestBed.inject(Router).lastSuccessfulNavigation()?.finalUrl?.toString();
}

describe('guards', () => {
  it('lead somebody who is not signed in to the login and back', async () => {
    expect(await open('/account', null)).toBe('/sign-in?returnUrl=%2Faccount');
  });

  it('let a member in', async () => {
    expect(await open('/members', anna)).toBe('/members');
  });

  it('ask for the missing profile first', async () => {
    expect(await open('/members', { ...anna, profileComplete: false })).toBe('/complete-profile');
  });

  it('do not ask for a profile that is complete', async () => {
    expect(await open('/complete-profile', anna)).toBe(homePath);
  });

  it('keep a signed-in member away from the login', async () => {
    expect(await open('/sign-in', anna)).toBe(homePath);
  });

  it.each([
    ['PhotoModerator', '/forbidden'],
    ['Moderator', '/moderation/reports'],
  ])('lead with %s from a page for moderators to %s', async (permission, expected) => {
    const user = { ...anna, permissions: ['Public', permission] };
    expect(await open('/moderation/reports', user)).toBe(expected);
  });

  it('lead somebody with other work and without a profile to the first page of it', async () => {
    const auditor = { ...anna, permissions: ['Public', 'AuditReader'], profileComplete: false };
    expect(await open('/members', auditor)).toBe('/admin/audit');
  });

  it('let somebody without a profile to the own account', async () => {
    expect(await open('/account', { ...anna, profileComplete: false })).toBe('/account');
  });

  it('show the error page when the server does not answer', async () => {
    expect(await open('/members', new AppError('offline'))).toBe(
      '/server-error?returnUrl=%2Fmembers',
    );
  });

  it('open the registration when the server offers it', async () => {
    expect(await open('/register', null)).toBe('/register');
  });

  it.each([
    ['is closed', { registrationOpen: false }],
    ['waits for the first administrator', { setupNeeded: true }],
    ['cannot be asked for', new AppError('offline')],
  ])('lead to the login when the registration %s', async (_text, offer) => {
    expect(await open('/register', null, offer)).toBe('/sign-in');
  });
});
