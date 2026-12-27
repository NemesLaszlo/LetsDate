import { Component, inject, signal } from '@angular/core';
import { apply, form, FormRoot } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { NewAccount } from '../../api/account-api';
import { homePath } from '../../core/app-info';
import { Session } from '../../core/session';
import {
  DatingDetails,
  datingRules,
  emptyDatingDetails,
  toOwnFields,
} from '../../dating/dating-details';
import { DatingFields } from '../../dating/dating-fields';
import { FormError } from '../../shared/form/form-error';
import { submission } from '../../shared/form/submission';
import { TextField } from '../../shared/form/text-field';
import { SubmitButton } from '../../shared/submit-button';
import { minimumPassword, newAccountRules } from './account-rules';

/**
 * A new account, together with the application's own fields. This is the one place where the account pages know about dating:
 * the import above and the lines about `details`. An application without own fields leaves them out.
 */
@Component({
  selector: 'app-register-page',
  imports: [DatingFields, FormError, FormRoot, RouterLink, SubmitButton, TextField],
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
          [hint]="passwordHint"
          [field]="form.password"
        />
        <h2>Your profile</h2>
        <app-dating-fields [details]="form.details" />
        <app-submit-button [busy]="form().submitting()">Create account</app-submit-button>
      </form>
    </section>
    <p class="below">Already a member? <a routerLink="/sign-in">Sign in</a></p>
  `,
  styleUrl: '../../layout/account-page.scss',
  styles: `
    .below {
      margin-top: 1.25rem;
    }
  `,
})
export class RegisterPage {
  private readonly session = inject(Session);
  private readonly router = inject(Router);

  protected readonly passwordHint = `At least ${minimumPassword} characters`;
  private readonly model = signal<NewAccount & { details: DatingDetails }>({
    userName: '',
    email: '',
    password: '',
    details: emptyDatingDetails,
  });
  protected readonly form = form(
    this.model,
    (path) => {
      apply(path, newAccountRules);
      apply(path.details, datingRules);
    },
    {
      submission: submission(
        async ({ details, ...account }: NewAccount & { details: DatingDetails }) => {
          await this.session.register(account, toOwnFields(details));
          await this.router.navigateByUrl(homePath);
        },
      ),
    },
  );
}
