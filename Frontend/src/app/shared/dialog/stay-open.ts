import { inject } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';

/** For the constructor of a dialog: Escape and a click beside the dialog do not close it while `busy` is true. */
export function stayOpenWhile(busy: () => boolean): void {
  const dialog = inject<MatDialogRef<unknown>>(MatDialogRef);
  // Read at the moment of the key or the click. An effect would set it a little late, and lose the result of the dialog.
  Object.defineProperty(dialog, 'disableClose', { get: busy });
}
