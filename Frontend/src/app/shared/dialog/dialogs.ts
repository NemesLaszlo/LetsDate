import { ComponentType } from '@angular/cdk/portal';
import { Location } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';

/** Opens every dialog of the application. */
@Injectable({ providedIn: 'root' })
export class Dialogs {
  private readonly dialog = inject(MatDialog);
  private readonly location = inject(Location);

  /** From the click on, also while the dialog does not have the focus yet. */
  get isOpen(): boolean {
    return this.dialog.openDialogs.length > 0;
  }

  /**
   * Resolves to the result with which the dialog closes itself, or to nothing after "Cancel", Escape, a click beside it and
   * the back button of the browser.
   * Only the first of them counts: Material would take a second one, during the closing animation, as the new result.
   */
  open<Result, Data = unknown>(
    component: ComponentType<unknown>,
    config: MatDialogConfig<Data>,
  ): Promise<Result | undefined> {
    let isClosing = false;
    const closePredicate = (result: unknown) => {
      // Material asks `disableClose` only for Escape and a click beside the dialog, not for "Cancel".
      if (isClosing || (dialog.disableClose && !result)) return false;
      isClosing = true;
      return true;
    };
    const dialog: MatDialogRef<unknown, Result> = this.dialog.open<unknown, Data, Result>(
      component,
      { ...config, closePredicate, closeOnNavigation: false },
    );
    // Material would remove the dialog without asking, also one that saves, and nobody would hear how that ended.
    const back = this.location.subscribe(() => dialog.close());
    return firstValueFrom(dialog.afterClosed()).finally(() => back.unsubscribe());
  }
}
