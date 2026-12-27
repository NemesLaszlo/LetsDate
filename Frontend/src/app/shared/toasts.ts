import { inject, Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { toAppError } from '../core/http/app-error';

/** Short messages at the edge of the screen, read aloud by a screen reader. */
@Injectable({ providedIn: 'root' })
export class Toasts {
  private readonly bar = inject(MatSnackBar);

  done(text: string): void {
    this.bar.open(text, undefined, { duration: 4000 });
  }

  /** For an action that failed. An error stays until it is closed. */
  failed(error: unknown): void {
    this.bar.open(toAppError(error).message, 'Close', { politeness: 'assertive' });
  }
}
