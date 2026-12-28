import { ComponentType } from '@angular/cdk/portal';
import { inject, Injectable } from '@angular/core';
import { MatDialog, MatDialogConfig } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';

/** Opens every dialog of the application. */
@Injectable({ providedIn: 'root' })
export class Dialogs {
  private readonly dialog = inject(MatDialog);

  /** From the click on, also while the dialog does not have the focus yet. */
  get isOpen(): boolean {
    return this.dialog.openDialogs.length > 0;
  }

  /**
   * Resolves to the result with which the dialog closes itself, or to undefined after "Cancel", Escape and a click beside it.
   * Only the first of them counts: Material would take a second one, during the closing animation, as the new result.
   */
  open<Result, Data = unknown>(
    component: ComponentType<unknown>,
    config: MatDialogConfig<Data>,
  ): Promise<Result | undefined> {
    let isClosing = false;
    const closePredicate = () => {
      const isFirst = !isClosing;
      isClosing = true;
      return isFirst;
    };
    const dialog = this.dialog.open<unknown, Data, Result>(component, {
      ...config,
      closePredicate,
    });
    return firstValueFrom(dialog.afterClosed());
  }
}
