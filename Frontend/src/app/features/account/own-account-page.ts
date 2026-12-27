import { Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { Session } from '../../core/session';
import { Toasts } from '../../shared/toasts';
import { DeleteAccountDialog } from './delete-account-dialog';

/** The account of the signed-in user, which is what they sign in with. What others see is on the profile page. */
@Component({
  selector: 'app-own-account-page',
  imports: [MatButton],
  template: `
    <div class="page-head"><h1>Your account</h1></div>
    @if (session.user(); as user) {
      <dl class="panel">
        <div>
          <dt class="small muted">User name</dt>
          <dd>{{ user.userName }}</dd>
        </div>
        <div>
          <dt class="small muted">Email</dt>
          <dd>{{ user.email }}</dd>
        </div>
      </dl>
      <section>
        <h2>Delete your account</h2>
        <p class="muted">
          Your profile, your photos and all your conversations are deleted. The conversations also
          disappear for the people you wrote with.
        </p>
        <button class="danger" matButton="outlined" type="button" (click)="deleteAccount()">
          Delete account
        </button>
      </section>
    }
  `,
  styles: `
    dl {
      display: grid;
      gap: 1rem;
      max-width: 46rem;
      padding: 1rem;
    }
    dd {
      overflow-wrap: anywhere;
    }
    section {
      display: grid;
      justify-items: start;
      gap: 0.5rem;
      max-width: 46rem;
      margin-top: 2rem;
    }
    button {
      margin-top: 0.5rem;
    }
    @media (min-width: 720px) {
      dl {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        padding: 1.5rem;
      }
    }
  `,
})
export class OwnAccountPage {
  protected readonly session = inject(Session);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly toasts = inject(Toasts);

  protected deleteAccount(): void {
    this.dialog
      .open<DeleteAccountDialog, void, boolean>(DeleteAccountDialog, { width: '26rem' })
      .afterClosed()
      .subscribe((deleted) => {
        if (!deleted) return;
        void this.router.navigateByUrl('/sign-in');
        this.toasts.done('Your account was deleted');
      });
  }
}
