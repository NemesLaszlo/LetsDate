import { inject, linkedSignal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { Session } from './session';

/** A number of the server that the frame shows. It belongs to the signed-in user and is 0 again for the next one. */
export abstract class ServerCount {
  private readonly session = inject(Session);
  private readonly value = linkedSignal({ source: this.session.userId, computation: () => 0 });
  private request: Subscription | undefined;

  readonly count = this.value.asReadonly();

  protected abstract ask(): Observable<number>;

  /** Asks again. An answer that is still on its way is older and does not count any more. */
  refresh(): void {
    this.request?.unsubscribe();
    const userId = this.session.userId();
    this.request = this.ask().subscribe({
      next: (count) => {
        if (this.session.userId() === userId) this.value.set(count);
      },
      // Without an answer the last number stays; the page itself shows what is wrong.
      error: () => undefined,
    });
  }
}
