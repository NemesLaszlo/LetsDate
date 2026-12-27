import { inject, Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { Confirmation, ConfirmDialog } from './confirm-dialog';

@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly dialog = inject(MatDialog);

  /** True when the person confirmed; Escape and a click next to the dialog mean no. */
  async ask(confirmation: Confirmation): Promise<boolean> {
    const dialog = this.dialog.open<ConfirmDialog, Confirmation, boolean>(ConfirmDialog, {
      data: confirmation,
      role: 'alertdialog',
      width: '26rem',
    });
    return (await firstValueFrom(dialog.afterClosed())) ?? false;
  }
}
