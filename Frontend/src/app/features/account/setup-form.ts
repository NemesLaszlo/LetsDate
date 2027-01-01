import { Component, inject, output, signal } from '@angular/core';
import { apply, form, FormRoot, required, validate } from '@angular/forms/signals';
import { NewAccount } from '../../api/account-api';
import { Session } from '../../core/session';
import { FormError } from '../../shared/form/form-error';
import { submission } from '../../shared/form/submission';
import { TextField } from '../../shared/form/text-field';
import { SubmitButton } from '../../shared/submit-button';
import { newAccountRules } from './account-rules';

/** Creates the first administrator of a new installation and signs in with it. */
@Component({
  selector: 'app-setup-form',
  imports: [FormError, FormRoot, SubmitButton, TextField],
  template: `
    <form class="stack" [formRoot]="form">
      <app-form-error [form]="form" />
      <app-text-field label="User name" autocomplete="username" plain [field]="form.userName" />
      <app-text-field label="Email" type="email" autocomplete="email" plain [field]="form.email" />
      <app-text-field
        label="Password"
        type="password"
        autocomplete="new-password"
        hint="At least 10 characters"
        [field]="form.password"
      />
      <app-text-field
        label="Repeat password"
        type="password"
        autocomplete="new-password"
        [field]="form.repeated"
      />
      <app-submit-button [busy]="form().submitting()">Create administrator</app-submit-button>
    </form>
  `,
  styleUrl: '../../layout/account-page.scss',
})
export class SetupForm {
  private readonly session = inject(Session);
  readonly done = output();

  private readonly model = signal<NewAccount & { repeated: string }>({
    userName: '',
    email: '',
    password: '',
    repeated: '',
  });
  protected readonly form = form(
    this.model,
    (path) => {
      apply(path, newAccountRules);
      required(path.repeated, { message: 'Enter the password again.' });
      validate(path.repeated, ({ value, valueOf }) =>
        value() && value() !== valueOf(path.password)
          ? { kind: 'repeated', message: 'The passwords are not the same.' }
          : undefined,
      );
    },
    {
      submission: submission(
        async ({ userName, email, password }: NewAccount & { repeated: string }) => {
          await this.session.setUp({ userName, email, password });
          this.done.emit();
        },
      ),
    },
  );
}
