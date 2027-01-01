import { Component, inject, signal } from '@angular/core';
import { form, FormRoot, required } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import {
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { Session } from '../../core/session';
import { stayOpenWhile } from '../../shared/dialog/stay-open';
import { FormError } from '../../shared/form/form-error';
import { submission } from '../../shared/form/submission';
import { TextField } from '../../shared/form/text-field';
import { SubmitButton } from '../../shared/submit-button';
import { Toasts } from '../../shared/toasts';

/** Asks for the password, so that nobody deletes the account of somebody who left the screen. */
@Component({
  selector: 'app-delete-account-dialog',
  imports: [
    FormError,
    FormRoot,
    MatButton,
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
    MatDialogTitle,
    SubmitButton,
    TextField,
  ],
  template: `
    <form [formRoot]="form">
      <h2 mat-dialog-title>Delete your account?</h2>
      <mat-dialog-content>
        <p>This cannot be undone. Enter your password to confirm.</p>
        <app-form-error [form]="form" />
        <app-text-field
          label="Password"
          type="password"
          autocomplete="current-password"
          [field]="form.password"
        />
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button matButton type="button" mat-dialog-close [disabled]="form().submitting()">
          Cancel
        </button>
        <app-submit-button danger [busy]="form().submitting()">Delete account</app-submit-button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    mat-dialog-content {
      display: grid;
      gap: 1.25rem;
    }
  `,
})
export class DeleteAccountDialog {
  private readonly session = inject(Session);
  private readonly toasts = inject(Toasts);
  private readonly dialog = inject<MatDialogRef<DeleteAccountDialog, boolean>>(MatDialogRef);

  private readonly model = signal({ password: '' });
  protected readonly form = form(
    this.model,
    (path) => required(path.password, { message: 'Enter your password.' }),
    {
      submission: submission(async ({ password }: { password: string }) => {
        await this.session.deleteAccount(password);
        // Here and not in the page, which is gone by now.
        this.toasts.done('Your account was deleted');
        this.dialog.close(true);
      }),
    },
  );

  constructor() {
    // Closing it now would leave the person on a page of an account that is about to be gone.
    stayOpenWhile(() => this.form().submitting());
  }
}
