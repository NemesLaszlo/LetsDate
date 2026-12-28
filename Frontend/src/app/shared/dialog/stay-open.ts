import { effect, inject } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';

/** For the constructor of a dialog: Escape and a click beside the dialog do not close it while `busy` is true. */
export function stayOpenWhile(busy: () => boolean): void {
  const dialog = inject<MatDialogRef<unknown>>(MatDialogRef);
  effect(() => {
    dialog.disableClose = busy();
  });
}
