import { inject, Injectable, signal } from '@angular/core';
import { MessagesApi } from '../api/messages-api';

/** The number of unread messages in the navigation. The chat connection will call `refresh` when a message arrives. */
@Injectable({ providedIn: 'root' })
export class Unread {
  private readonly api = inject(MessagesApi);
  private readonly value = signal(0);
  readonly count = this.value.asReadonly();

  refresh(): void {
    // Without an answer the last number stays; the page itself shows what is wrong.
    this.api
      .unreadCount()
      .subscribe({ next: (count) => this.value.set(count), error: () => undefined });
  }
}
