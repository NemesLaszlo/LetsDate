import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of, throwError } from 'rxjs';
import { AccountApi } from '../api/account-api';
import { SignedInUser, SignInOptions } from '../api/models';
import {
  incompleteProfileGuard,
  memberGuard,
  moderatorGuard,
  registrationGuard,
  signedOutGuard,
} from './guards';
import { AppError } from './http/app-error';

@Component({ template: '' })
class Page {}

const anna: SignedInUser = {
  id: 'm1',
  userName: 'anna',
  email: 'anna@example.com',
  knownAs: 'Anna',
  photoUrl: null,
  roles: ['Member'],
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
        { path: 'members', component: Page, canActivate: [memberGuard] },
        { path: 'admin', component: Page, canActivate: [memberGuard, moderatorGuard] },
        { path: 'not-found', component: Page },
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
    expect(await open('/admin', null)).toBe('/sign-in?returnUrl=%2Fadmin');
  });

  it('let a member in', async () => {
    expect(await open('/members', anna)).toBe('/members');
  });

  it('ask for the missing profile first', async () => {
    expect(await open('/members', { ...anna, profileComplete: false })).toBe('/complete-profile');
  });

  it('do not ask for a profile that is complete', async () => {
    expect(await open('/complete-profile', anna)).toBe('/members');
  });

  it('keep a signed-in member away from the login', async () => {
    expect(await open('/sign-in', anna)).toBe('/members');
  });

  it('show the admin page only to moderators and administrators', async () => {
    expect(await open('/admin', anna)).toBe('/not-found');
  });

  it('let a moderator in', async () => {
    expect(await open('/admin', { ...anna, roles: ['Member', 'Moderator'] })).toBe('/admin');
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
