import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AccountApi, SignInOptions } from '../../api/account-api';
import { homePath } from '../../core/app-info';
import { AppError } from '../../core/http/app-error';
import { registerIcons } from '../../shared/icons';
import { SignInPage } from './sign-in-page';

describe('SignInPage', () => {
  async function show(options: SignInOptions | AppError, more: object = {}): Promise<HTMLElement> {
    const answer = options instanceof AppError ? throwError(() => options) : of(options);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AccountApi, useValue: { options: () => answer, ...more } },
      ],
    });
    TestBed.runInInjectionContext(registerIcons);
    const fixture = TestBed.createComponent(SignInPage);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }
  const names = (element: HTMLElement) =>
    [...element.querySelectorAll('mat-label')].map((label) => label.textContent?.trim());

  it('shows the password form and the providers together', async () => {
    const element = await show({
      methods: ['local', 'microsoft', 'google'],
      registrationOpen: true,
      setupNeeded: false,
    });
    expect(names(element)).toEqual(['User name', 'Password']);
    for (const name of ['Microsoft', 'Google']) {
      expect(element.textContent).toContain(name);
    }
    expect(element.querySelector('a[href="/register"]')).not.toBeNull();
  });

  it('lets the browser go to the provider, and back to the page that was asked for', async () => {
    const startSignIn = vi.fn();
    const element = await show(
      { methods: ['google'], registrationOpen: false, setupNeeded: false },
      { startSignIn },
    );
    const button = element.querySelector<HTMLButtonElement>('app-provider-button button')!;
    button.click();
    await new Promise((done) => setTimeout(done));
    TestBed.tick();
    expect(startSignIn).toHaveBeenCalledExactlyOnceWith('google', homePath);
    expect(button.disabled).toBe(true);

    // "Back" in the browser shows the page as it was left.
    window.dispatchEvent(new Event('pageshow'));
    TestBed.tick();
    expect(button.disabled).toBe(false);
  });

  it('has no form when only a provider is offered', async () => {
    const element = await show({
      methods: ['google'],
      registrationOpen: false,
      setupNeeded: false,
    });
    expect(names(element)).toEqual([]);
    expect(element.textContent).toContain('Google');
    expect(element.querySelector('a[href="/register"]')).toBeNull();
  });

  it('asks for the first administrator while there is none', async () => {
    const element = await show({
      methods: ['local', 'google'],
      registrationOpen: true,
      setupNeeded: true,
    });
    expect(names(element)).toEqual(['User name', 'Email', 'Password', 'Repeat password']);
    expect(element.textContent).not.toContain('Google');
    expect(element.querySelector('a[href="/register"]')).toBeNull();
  });

  it('says what is wrong when the server does not answer', async () => {
    const element = await show(new AppError('offline'));
    expect(element.textContent).toContain('No connection to the server');
  });
});
