import { inject, Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { ReportSubject } from '../../api/safety-api';
import { Toasts } from '../toasts';
import { ReportDialog, ReportDialogData, ReportResult } from './report-dialog';

/** Reports a member, a photo or a message, behind every button that offers it. */
@Injectable({ providedIn: 'root' })
export class Reports {
  private readonly dialog = inject(MatDialog);
  private readonly toasts = inject(Toasts);

  /**
   * Resolves to true when the member was blocked as well, and so is not visible any more.
   * `blockable` is the id of the member whom the dialog offers to block. Without it, for example in a closed conversation,
   * there is no such box.
   */
  async open(subject: ReportSubject, blockable: string | null = null): Promise<boolean> {
    const dialog = this.dialog.open<ReportDialog, ReportDialogData, ReportResult>(ReportDialog, {
      data: { subject, blockable },
      width: '30rem',
      // On a phone, the first field would open the keyboard or its list at once.
      autoFocus: 'dialog',
    });
    const result = await firstValueFrom(dialog.afterClosed());
    if (result) {
      this.toasts.done(
        result.blocked
          ? 'Your report was sent, and this person is blocked'
          : 'Your report was sent',
      );
    }
    return result?.blocked ?? false;
  }
}
