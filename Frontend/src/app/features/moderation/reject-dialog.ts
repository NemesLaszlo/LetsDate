import { Component, inject, signal } from '@angular/core';
import { form, FormRoot, maxLength, required } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { ModerationApi, PhotoToReview } from '../../api/moderation-api';
import { stayOpenWhile } from '../../shared/dialog/stay-open';
import { FormError } from '../../shared/form/form-error';
import { submission } from '../../shared/form/submission';
import { TextField } from '../../shared/form/text-field';
import { SubmitButton } from '../../shared/submit-button';

const longest = 200;

/** Rejects a photo with a reason. Closes with true afterwards. */
@Component({
  selector: 'app-reject-dialog',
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
      <h2 mat-dialog-title>Reject this photo?</h2>
      <mat-dialog-content>
        <p>{{ photo.knownAs }} reads the reason and can add another photo.</p>
        <app-form-error [form]="form" />
        <app-text-field label="Reason" [rows]="3" [field]="form.reason" />
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button matButton type="button" mat-dialog-close [disabled]="form().submitting()">
          Cancel
        </button>
        <app-submit-button danger [busy]="form().submitting()">Reject photo</app-submit-button>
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
export class RejectDialog {
  private readonly api = inject(ModerationApi);
  private readonly dialog = inject<MatDialogRef<RejectDialog, boolean>>(MatDialogRef);
  protected readonly photo = inject<PhotoToReview>(MAT_DIALOG_DATA);

  private readonly model = signal({ reason: '' });
  protected readonly form = form(
    this.model,
    (path) => {
      required(path.reason, { message: 'Write why this photo is not approved.' });
      maxLength(path.reason, longest, { message: `Use at most ${longest} characters.` });
    },
    {
      submission: submission(async ({ reason }: { reason: string }) => {
        const request = this.api.rejectPhoto(this.photo.id, reason);
        await firstValueFrom(request, { defaultValue: undefined });
        this.dialog.close(true);
      }),
    },
  );

  constructor() {
    stayOpenWhile(() => this.form().submitting());
  }
}
