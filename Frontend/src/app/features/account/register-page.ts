import { Component, inject, signal } from '@angular/core';
import { apply, form, FormRoot } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { Registration } from '../../api/models';
import { Session } from '../../core/session';
import { FormError } from '../../shared/form/form-error';
import { submission } from '../../shared/form/submission';
import { TextField } from '../../shared/form/text-field';
import { SubmitButton } from '../../shared/submit-button';
import { detailsRules, emptyDetails, newAccountRules } from './account-rules';
import { DetailsFields } from './details-fields';

@Component({
  selector: 'app-register-page',
  imports: [DetailsFields, FormError, FormRoot, RouterLink, SubmitButton, TextField],
  template: `
    <section class="panel stack">
      <h1>Create an account</h1>
      <form class="stack" [formRoot]="form">
        <app-form-error [form]="form" />
        <app-text-field label="User name" autocomplete="username" plain [field]="form.userName" />
        <app-text-field
          label="Email"
          type="email"
          autocomplete="email"
          plain
          [field]="form.email"
        />
        <app-text-field
          label="Password"
          type="password"
          autocomplete="new-password"
          hint="At least 10 characters"
          [field]="form.password"
        />
        <h2>Your profile</h2>
        <app-details-fields [details]="form.details" />
        <app-submit-button [busy]="form().submitting()">Create account</app-submit-button>
      </form>
    </section>
    <p class="below">Already a member? <a routerLink="/sign-in">Sign in</a></p>
  `,
  styleUrl: './account-page.scss',
  styles: `
    .below {
      margin-top: 1.25rem;
    }
  `,
})
export class RegisterPage {
  private readonly session = inject(Session);
  private readonly router = inject(Router);

  private readonly model = signal<Registration>({
    userName: '',
    email: '',
    password: '',
    details: emptyDetails,
  });
  protected readonly form = form(
    this.model,
    (path) => {
      apply(path, newAccountRules);
      apply(path.details, detailsRules);
    },
    {
      submission: submission(async (value: Registration) => {
        await this.session.register(value);
        await this.router.navigateByUrl('/members');
      }),
    },
  );
}
