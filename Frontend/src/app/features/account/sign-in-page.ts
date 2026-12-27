import { Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { form, FormRoot, required } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { Router, RouterLink } from '@angular/router';
import { AccountApi } from '../../api/account-api';
import { Credentials, Provider, SignInMethod } from '../../api/models';
import { safeReturnUrl } from '../../core/return-url';
import { Session } from '../../core/session';
import { FormError } from '../../shared/form/form-error';
import { submission } from '../../shared/form/submission';
import { TextField } from '../../shared/form/text-field';
import { LoadState } from '../../shared/states/load-state';
import { SubmitButton } from '../../shared/submit-button';
import { Toasts } from '../../shared/toasts';
import { SetupForm } from './setup-form';

const providerLabels: Record<Provider, string> = {
  microsoft: 'Microsoft',
  google: 'Google',
};

/**
 * Shows the password form and the providers, as far as the server offers them. In a new installation, it asks for the first administrator
 * instead.
 */
@Component({
  selector: 'app-sign-in-page',
  imports: [
    FormError,
    FormRoot,
    LoadState,
    MatButton,
    RouterLink,
    SetupForm,
    SubmitButton,
    TextField,
  ],
  templateUrl: './sign-in-page.html',
  styleUrls: ['./account-page.scss', './sign-in-page.scss'],
})
export class SignInPage {
  private readonly api = inject(AccountApi);
  private readonly session = inject(Session);
  private readonly router = inject(Router);
  private readonly toasts = inject(Toasts);

  readonly returnUrl = input<string>();

  protected readonly options = rxResource({ stream: () => this.api.options() });
  private readonly methods = computed<SignInMethod[]>(() =>
    this.options.hasValue() ? this.options.value().methods : [],
  );
  protected readonly hasLocal = computed(() => this.methods().includes('local'));
  protected readonly providers = computed(() =>
    (Object.keys(providerLabels) as Provider[])
      .filter((id) => this.methods().includes(id))
      .map((id) => ({ id, label: providerLabels[id] })),
  );

  protected readonly canRegister = computed(() => {
    if (!this.options.hasValue()) return false;
    const { registrationOpen, setupNeeded } = this.options.value();
    return registrationOpen && !setupNeeded && this.hasLocal();
  });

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

  protected signInWith(provider: Provider): void {
    this.leaving.set(true);
    this.session
      .signInWith(provider, safeReturnUrl(this.returnUrl()))
      .then(() => this.go())
      .catch((error: unknown) => {
        this.leaving.set(false);
        this.toasts.failed(error);
      });
  }

  protected go(): Promise<boolean> {
    return this.router.navigateByUrl(safeReturnUrl(this.returnUrl()));
  }
}
