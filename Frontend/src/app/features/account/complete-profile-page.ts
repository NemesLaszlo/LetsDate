import { Component, inject, signal } from '@angular/core';
import { form, FormRoot } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { Router } from '@angular/router';
import { ProfileDetails } from '../../api/models';
import { Session } from '../../core/session';
import { FormError } from '../../shared/form/form-error';
import { submission } from '../../shared/form/submission';
import { SubmitButton } from '../../shared/submit-button';
import { Toasts } from '../../shared/toasts';
import { detailsRules, emptyDetails } from './account-rules';
import { DetailsFields } from './details-fields';

/** For somebody who signed in with a provider, which knows nothing about a dating profile. */
@Component({
  selector: 'app-complete-profile-page',
  imports: [DetailsFields, FormError, FormRoot, MatButton, SubmitButton],
  template: `
    <section class="panel stack">
      <div>
        <h1>Complete your profile</h1>
        <p class="intro muted">Other members see this, except your exact date of birth.</p>
      </div>
      <form class="stack" [formRoot]="form">
        <app-form-error [form]="form" />
        <app-details-fields [details]="form" />
        <app-submit-button [busy]="form().submitting()">Save and continue</app-submit-button>
      </form>
      <button matButton type="button" (click)="signOut()">Sign out</button>
    </section>
  `,
  styleUrl: './account-page.scss',
})
export class CompleteProfilePage {
  private readonly session = inject(Session);
  private readonly router = inject(Router);
  private readonly toasts = inject(Toasts);

  private readonly model = signal<ProfileDetails>({
    ...emptyDetails,
    knownAs: this.session.user()?.knownAs ?? '',
  });
  protected readonly form = form(this.model, detailsRules, {
    submission: submission(async (value: ProfileDetails) => {
      await this.session.completeProfile(value);
      await this.router.navigateByUrl('/members');
    }),
  });

  protected signOut(): void {
    this.session
      .signOut()
      .then(() => this.router.navigateByUrl('/sign-in'))
      .catch((error: unknown) => this.toasts.failed(error));
  }
}
