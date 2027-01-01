import { inject, Injectable } from '@angular/core';
import { MessagesApi } from '../api/messages-api';
import { ServerCount } from './server-count';

/** The number of unread messages in the navigation. The chat connection will call `refresh` when a message arrives. */
@Injectable({ providedIn: 'root' })
export class Unread extends ServerCount {
  private readonly api = inject(MessagesApi);

  protected override ask() {
    return this.api.unreadCount();
  }
}
