import { inject, Injectable, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MessagesApi } from '../../api/messages-api';
import { ConversationFilter } from '../../api/models';
import { Unread } from '../../core/unread';
import { lastValue } from '../../shared/last-value';

/** The list of conversations. The open conversation tells it when something changed. */
@Injectable()
export class Conversations {
  private readonly api = inject(MessagesApi);
  private readonly unread = inject(Unread);

  readonly filter = signal<ConversationFilter>('inbox');
  readonly all = rxResource({
    params: () => this.filter(),
    stream: ({ params }) => this.api.conversations(params),
  });
  readonly shown = lastValue(this.all);

  changed(): void {
    this.all.reload();
    this.unread.refresh();
  }
}
