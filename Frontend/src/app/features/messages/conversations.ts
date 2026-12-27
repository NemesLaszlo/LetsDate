import { computed, inject, Injectable, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { Conversation, ConversationFilter, MessagesApi } from '../../api/messages-api';
import { Unread } from '../../core/unread';
import { lastValue } from '../../shared/last-value';
import { Entry, Outbox } from './outbox';

export interface ConversationRow extends Conversation {
  /** The last text is a message that could not be sent. */
  failed: boolean;
}

/** The list of conversations. The open conversation tells it when something changed. */
@Injectable()
export class Conversations {
  private readonly api = inject(MessagesApi);
  private readonly unread = inject(Unread);
  private readonly outbox = inject(Outbox);

  readonly filter = signal<ConversationFilter>('inbox');
  readonly all = rxResource({
    params: () => this.filter(),
    stream: ({ params }) => this.api.conversations(params),
  });
  private readonly loaded = lastValue(this.all);
  readonly shown = computed(() => {
    const loaded = this.loaded();
    return loaded && withFailed(loaded, this.outbox.all(), this.filter() === 'inbox');
  });

  constructor() {
    this.outbox.attempts
      .pipe(
        filter(({ sent }) => sent),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.changed());
  }

  changed(): void {
    this.all.reload();
    this.unread.refresh();
  }
}

/**
 * Shows an unsent message as the last one of its conversation. When it is the first message to somebody, the server does not
 * have the conversation yet; `addMissing` puts it at the top.
 */
export function withFailed(
  loaded: readonly Conversation[],
  outbox: readonly Entry[],
  addMissing: boolean,
): ConversationRow[] {
  const failed = new Map(
    outbox
      .filter(({ message }) => message.state === 'failed')
      .map((entry) => [entry.partner.id, entry]),
  );
  const rows = loaded.map((one): ConversationRow => {
    const text = failed.get(one.id)?.message.text;
    failed.delete(one.id);
    return text === undefined
      ? { ...one, failed: false }
      : { ...one, failed: true, lastText: text, lastIsMine: true };
  });
  if (!addMissing) return rows;
  const missing = [...failed.values()].map(({ partner, message }): ConversationRow => ({
    ...partner,
    lastText: message.text,
    lastAt: message.sentAt,
    lastIsMine: true,
    unread: 0,
    failed: true,
  }));
  return [...missing.reverse(), ...rows];
}
