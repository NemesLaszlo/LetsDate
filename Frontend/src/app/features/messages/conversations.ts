import { computed, inject, Injectable, linkedSignal, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, forkJoin, map } from 'rxjs';
import { Conversation, ConversationFilter, MessagesApi } from '../../api/messages-api';
import { Unread } from '../../core/unread';
import { lastValue } from '../../shared/last-value';
import { Entry, Outbox, Target } from './outbox';
import { isMine, textOf } from './shown-message';

export interface ConversationRow extends Target {
  /** Null when the user has deleted all messages. */
  last: {
    text: string;
    at: Date;
    isMine: boolean;
    /** It could not be sent. */
    failed: boolean;
  } | null;
  unread: number;
}

/** The list of conversations. The open conversation tells it when something changed. */
@Injectable()
export class Conversations {
  private readonly api = inject(MessagesApi);
  private readonly unread = inject(Unread);
  private readonly outbox = inject(Outbox);

  readonly filter = signal<ConversationFilter>('Inbox');
  /** How many pages of the server are on the page, one below the other. */
  private readonly pages = linkedSignal({ source: this.filter, computation: () => 1 });
  readonly all = rxResource({
    params: () => ({ filter: this.filter(), pages: this.pages() }),
    stream: ({ params }) => {
      const requests = Array.from({ length: params.pages }, (_, index) =>
        this.api.conversations(params.filter, index + 1),
      );
      return forkJoin(requests).pipe(
        map((pages) => ({
          // Somebody can move to another page between two answers, and is then in both.
          items: [
            ...new Map(pages.flatMap(({ items }) => items).map((one) => [one.id, one])).values(),
          ],
          hasMore: pages[pages.length - 1].total > pages.length * pages[0].pageSize,
        })),
      );
    },
  });
  private readonly loaded = lastValue(this.all);
  readonly shown = computed(() => {
    const loaded = this.loaded();
    return loaded && withFailed(loaded.items, this.outbox.all(), this.filter() !== 'Unread');
  });
  readonly hasMore = computed(() => this.loaded()?.hasMore ?? false);

  constructor() {
    this.outbox.attempts
      .pipe(
        filter(({ sent }) => sent),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.changed());
  }

  showMore(): void {
    this.pages.update((pages) => pages + 1);
  }

  changed(): void {
    this.all.reload();
    this.unread.refresh();
  }
}

/**
 * Shows an unsent message as the last one of its conversation. When it is the first message to somebody, the server does not
 * list the conversation yet; `addMissing` puts it at the top.
 */
export function withFailed(
  loaded: readonly Conversation[],
  outbox: readonly Entry[],
  addMissing: boolean,
): ConversationRow[] {
  const failed = new Map(
    outbox
      .filter(({ message }) => message.state === 'failed')
      .map((entry) => [entry.target.id, entry]),
  );
  const rowOf = ({ target, message }: Entry, unread: number): ConversationRow => ({
    id: target.id,
    member: target.member,
    last: { text: message.text, at: message.sentAt, isMine: true, failed: true },
    unread,
  });
  const rows = loaded.map(({ id, member, lastMessage, unread }): ConversationRow => {
    const entry = failed.get(id);
    failed.delete(id);
    if (entry) return rowOf(entry, unread);
    const last = lastMessage && {
      text: textOf(lastMessage.kind, lastMessage.preview),
      at: lastMessage.createdAt,
      isMine: isMine(lastMessage, member),
      failed: false,
    };
    return { id, member, last, unread };
  });
  if (!addMissing) return rows;
  return [...[...failed.values()].map((entry) => rowOf(entry, 0)).reverse(), ...rows];
}
