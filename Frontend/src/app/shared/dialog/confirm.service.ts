import { inject, Injectable } from '@angular/core';
import { Confirmation, ConfirmDialog } from './confirm-dialog';
import { Dialogs } from './dialogs';

@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly dialogs = inject(Dialogs);

  /** True when the person confirmed; Escape and a click next to the dialog mean no. */
  async ask(confirmation: Confirmation): Promise<boolean> {
    const answer = await this.dialogs.open<boolean, Confirmation>(ConfirmDialog, {
      data: confirmation,
      role: 'alertdialog',
      width: '26rem',
    });
    return answer ?? false;
  }
}
