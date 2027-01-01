import { Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { form, FormRoot, required } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { AccountApi, Credentials, SignInMethod, SignInProvider } from '../../api/account-api';
import { AppInfo } from '../../core/app-info';
import { safeReturnUrl } from '../../core/return-url';
import { Session } from '../../core/session';
import { FormError } from '../../shared/form/form-error';
import { submission } from '../../shared/form/submission';
import { TextField } from '../../shared/form/text-field';
import { LoadState } from '../../shared/states/load-state';
import { SubmitButton } from '../../shared/submit-button';
import { ProviderButton } from './provider-button';
import { SetupForm } from './setup-form';

const allProviders: readonly SignInProvider[] = ['microsoft', 'google'];

/**
 * Shows the password form and the providers, as far as the server offers them. In a new installation, it asks for the first
 * administrator instead.
 */
@Component({
  selector: 'app-sign-in-page',
  imports: [
    FormError,
    FormRoot,
    LoadState,
    ProviderButton,
    RouterLink,
    SetupForm,
    SubmitButton,
    TextField,
  ],
  templateUrl: './sign-in-page.html',
  styleUrls: ['../../layout/account-page.scss', './sign-in-page.scss'],
  // "Back" from the page of the provider can bring this page back as it was left.
  host: { '(window:pageshow)': 'leaving.set(false)' },
})
export class SignInPage {
  private readonly api = inject(AccountApi);
  private readonly session = inject(Session);
  private readonly router = inject(Router);
  protected readonly info = inject(AppInfo);

  readonly returnUrl = input<string>();

  protected readonly options = rxResource({ stream: () => this.api.options() });
  private readonly methods = computed<SignInMethod[]>(() =>
    this.options.hasValue() ? this.options.value().methods : [],
  );
  protected readonly hasLocal = computed(() => this.methods().includes('local'));
  protected readonly providers = computed(() =>
    allProviders.filter((one) => this.methods().includes(one)),
  );

  protected readonly canRegister = computed(() => {
    if (!this.options.hasValue()) return false;
    const { registrationOpen, setupNeeded } = this.options.value();
    return registrationOpen && !setupNeeded && this.hasLocal();
  });

  /** The browser is on its way to the provider. */
  protected readonly leaving = signal(false);

  private readonly model = signal<Credentials>({ userName: '', password: '' });
  protected readonly form = form(
    this.model,
    (path) => {
      required(path.userName, { message: 'Enter your user name.' });
      required(path.password, { message: 'Enter your password.' });
    },
    {
      submission: submission(async (value: Credentials) => {
        await this.session.signIn(value);
        await this.go();
      }),
    },
  );

  protected signInWith(provider: SignInProvider): void {
    this.leaving.set(true);
    this.api.startSignIn(provider, safeReturnUrl(this.returnUrl()));
  }

  protected go(): Promise<boolean> {
    return this.router.navigateByUrl(safeReturnUrl(this.returnUrl()));
  }
}
