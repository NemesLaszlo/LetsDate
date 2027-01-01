import { Component, inject, signal } from '@angular/core';
import { form, FormRoot } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { Router, RouterLink } from '@angular/router';
import { homePath } from '../core/app-info';
import { Session } from '../core/session';
import { firstOpenPage } from '../layout/areas';
import { FormError } from '../shared/form/form-error';
import { submission } from '../shared/form/submission';
import { SubmitButton } from '../shared/submit-button';
import { SignOut } from '../shared/sign-out';
import { DatingDetails, datingRules, emptyDatingDetails, toOwnFields } from './dating-details';
import { DatingFields } from './dating-fields';

/** For accounts without a dating profile: after a login with a provider, and for the first administrator. */
@Component({
  selector: 'app-complete-profile-page',
  imports: [DatingFields, FormError, FormRoot, MatButton, RouterLink, SubmitButton],
  template: `
    <section class="panel stack">
      <div>
        <h1>Complete your profile</h1>
        <p class="intro muted">Other members see this, except your exact date of birth.</p>
      </div>
      <form class="stack" [formRoot]="form">
        <app-form-error [form]="form" />
        <app-dating-fields [details]="form" />
        <app-submit-button [busy]="form().submitting()">Save and continue</app-submit-button>
      </form>
      @if (workPage) {
        <a matButton [routerLink]="workPage">Not now</a>
      } @else {
        <button matButton type="button" (click)="signOut.run()">Sign out</button>
      }
    </section>
  `,
  styleUrl: '../layout/account-page.scss',
})
export class CompleteProfilePage {
  private readonly session = inject(Session);
  private readonly router = inject(Router);
  protected readonly signOut = inject(SignOut);

  /** For somebody who looks after the application, which needs no profile. */
  protected readonly workPage = firstOpenPage(this.session.user());

  private readonly model = signal<DatingDetails>({
    ...emptyDatingDetails,
    knownAs: this.session.user()?.displayName ?? '',
  });
  protected readonly form = form(this.model, datingRules, {
    submission: submission(async (value: DatingDetails) => {
      await this.session.completeProfile(toOwnFields(value));
      await this.router.navigateByUrl(homePath);
    }),
  });
}
