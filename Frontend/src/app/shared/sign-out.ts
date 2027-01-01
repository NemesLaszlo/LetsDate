import { inject, Injectable } from '@angular/core';
import { Session } from '../core/session';
import { Toasts } from './toasts';

/** What every "Sign out" button does. */
@Injectable({ providedIn: 'root' })
export class SignOut {
  private readonly session = inject(Session);
  private readonly toasts = inject(Toasts);

  run(): void {
    this.session.signOut().catch((error: unknown) => this.toasts.failed(error));
  }
}
