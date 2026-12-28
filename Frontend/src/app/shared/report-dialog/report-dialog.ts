import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength, required } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { MatCheckbox } from '@angular/material/checkbox';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { NewReport, ReportReason, ReportSubject, SafetyApi } from '../../api/safety-api';
import { stayOpenWhile } from '../dialog/stay-open';
import { FormError } from '../form/form-error';
import { Choice, SelectField } from '../form/select-field';
import { submission } from '../form/submission';
import { TextField } from '../form/text-field';
import { SubmitButton } from '../submit-button';

export interface ReportDialogData {
  subject: ReportSubject;
  /** The id of the member who can be blocked together with the report. */
  blockable: string | null;
}

/** Only when everything that was asked for is done. */
export interface ReportResult {
  blocked: boolean;
}

interface Input {
  reason: ReportReason | '';
  text: string;
  alsoBlock: boolean;
}

const reasons: Choice<ReportReason>[] = [
  { value: 'Spam', label: 'Spam or advertising' },
  { value: 'Harassment', label: 'Harassment or threats' },
  { value: 'FakeProfile', label: 'Fake profile' },
  { value: 'Inappropriate', label: 'Inappropriate content' },
  { value: 'Underage', label: 'Under 18' },
  { value: 'Other', label: 'Something else' },
];

const titles: Record<ReportSubject['kind'], string> = {
  Member: 'Report this person',
  Photo: 'Report this photo',
  Message: 'Report this message',
};

const longest = 500;

/**
 * Sends the report and then, when the box is ticked, the block. It cannot be the other way around: nobody can report somebody
 * whom they do not see any more. When only the block fails, the report stays sent and the dialog offers the block again.
 */
@Component({
  selector: 'app-report-dialog',
  imports: [
    FormError,
    FormField,
    FormRoot,
    MatButton,
    MatCheckbox,
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
    MatDialogTitle,
    SelectField,
    SubmitButton,
    TextField,
  ],
  template: `
    <form [formRoot]="form">
      <h2 mat-dialog-title>{{ blockFailed() ? 'Your report was sent' : title }}</h2>
      <mat-dialog-content>
        <div class="stack">
          @if (blockFailed()) {
            <p>This person is not blocked yet.</p>
            <app-form-error [form]="form" />
          } @else {
            <p class="muted">A moderator will read your report. The person does not learn of it.</p>
            <app-form-error [form]="form" />
            <app-select-field label="Reason" [choices]="reasons" [field]="form.reason" />
            <app-text-field label="What happened? (optional)" [rows]="3" [field]="form.text" />
            @if (data.blockable) {
              <mat-checkbox [formField]="form.alsoBlock">Also block this person</mat-checkbox>
            }
          }
        </div>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button matButton type="button" mat-dialog-close [disabled]="form().submitting()">
          {{ blockFailed() ? 'Close' : 'Cancel' }}
        </button>
        <!-- The same button for both, so that it keeps the focus. -->
        <app-submit-button [busy]="form().submitting()">
          {{ blockFailed() ? 'Block this person' : 'Send report' }}
        </app-submit-button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    // The label of the first field reaches above its frame.
    .stack {
      padding-top: 0.5rem;
    }
    mat-checkbox {
      margin: -0.5rem 0 0 -0.75rem;
    }
  `,
})
export class ReportDialog {
  private readonly api = inject(SafetyApi);
  private readonly dialog = inject<MatDialogRef<ReportDialog, ReportResult>>(MatDialogRef);
  protected readonly data = inject<ReportDialogData>(MAT_DIALOG_DATA);

  protected readonly title = titles[this.data.subject.kind];
  protected readonly reasons = reasons;
  /** The server has the report, and it is not sent again. */
  private reported = false;
  /** Only the block is missing. */
  protected readonly blockFailed = signal(false);

  private readonly model = signal<Input>({ reason: '', text: '', alsoBlock: false });
  protected readonly form = form(
    this.model,
    (path) => {
      required(path.reason, { message: 'Choose a reason.' });
      maxLength(path.text, longest, { message: `Use at most ${longest} characters.` });
    },
    { submission: submission((input: Input) => this.send(input)) },
  );

  constructor() {
    stayOpenWhile(() => this.form().submitting());
  }

  private async send({ reason, text, alsoBlock }: Input): Promise<void> {
    const { subject, blockable } = this.data;
    if (!this.reported) {
      const report = { ...subject, reason, text: text.trim() } as NewReport;
      await firstValueFrom(this.api.report(report), { defaultValue: undefined });
      this.reported = true;
    }
    const block = alsoBlock && blockable !== null;
    if (block) {
      try {
        await firstValueFrom(this.api.block(blockable), { defaultValue: undefined });
      } catch (error) {
        this.blockFailed.set(true);
        throw error;
      }
    }
    this.dialog.close({ blocked: block });
  }
}
