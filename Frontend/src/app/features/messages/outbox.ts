import { inject, Injectable, linkedSignal } from '@angular/core';
import { Subject, Subscription } from 'rxjs';
import { Conversation, MessagesApi } from '../../api/messages-api';
import { ErrorKind, toAppError } from '../../core/http/app-error';
import { newId } from '../../core/new-id';
import { Session } from '../../core/session';
import { ShownMessage } from './shown-message';

/** Where a message was written, so that the list can show a conversation that the server does not list yet. */
export type Target = Pick<Conversation, 'id' | 'member'>;

export interface Entry {
  target: Target;
  /** Its key never changes. The server knows the message by it when it is sent again. */
  message: ShownMessage;
}

/** With these, the message itself is refused. After every other error, the next message would fail as well. */
const refusals: ErrorKind[] = ['invalid', 'forbidden', 'notFound', 'conflict'];

/**
 * The messages that this browser has written, until a loaded conversation contains them. It lives outside of the pages, so a
 * message is not lost when the person goes to another conversation, and is sent even then. In each conversation only one
 * message is on its way at a time, so they arrive in the order in which they were written.
 */
@Injectable({ providedIn: 'root' })
export class Outbox {
  private readonly api = inject(MessagesApi);
  private readonly session = inject(Session);
  /** Oldest first. Empty again when somebody else signs in. */
  private readonly entries = linkedSignal<string | undefined, readonly Entry[]>({
    source: this.session.userId,
    computation: () => [],
  });
  /** What is on its way, by conversation. */
  private readonly running = new Map<string, { key: string; request: Subscription }>();

  readonly all = this.entries.asReadonly();
  /** Reports every attempt that ended. */
  readonly attempts = new Subject<{ conversationId: string; sent: boolean }>();

  /** The messages of one conversation, those that are sent by now included. */
  messages(conversationId: string): ShownMessage[] {
    return this.entries()
      .filter(({ target }) => target.id === conversationId)
      .map(({ message }) => message);
  }

  write({ id, member }: Target, text: string): void {
    const message: ShownMessage = {
      key: newId(),
      stored: null,
      isMine: true,
      text,
      sentAt: new Date(),
      state: 'sending',
    };
    this.entries.update((all) => [...all, { target: { id, member }, message }]);
    this.sendAll(id);
  }

  /** Sends everything in this conversation that is not sent yet, the oldest first. */
  sendAll(conversationId: string): void {
    this.change(conversationId, (message) =>
      message.state === 'failed' ? { ...message, state: 'sending' } : message,
    );
    this.next(conversationId);
  }

  /** Takes a message back that is not sent yet, and stops sending it. False when the server already has it. */
  takeBack(conversationId: string, key: string): boolean {
    const message = this.messages(conversationId).find((one) => one.key === key);
    if (!message || message.stored) return false;
    this.close(conversationId, [key]);
    if (this.running.get(conversationId)?.key === key) {
      this.running.get(conversationId)?.request.unsubscribe();
      this.running.delete(conversationId);
      this.next(conversationId);
    }
    return true;
  }

  /** These messages are in the loaded conversation, or deleted, so the outbox is done with them. */
  close(conversationId: string, keys: readonly string[]): void {
    this.entries.update((all) =>
      all.filter(
        ({ target, message }) => target.id !== conversationId || !keys.includes(message.key),
      ),
    );
  }

  private next(conversationId: string): void {
    if (this.running.has(conversationId)) return;
    const message = this.messages(conversationId).find(
      ({ stored, state }) => !stored && state === 'sending',
    );
    if (!message) return;

    const { key, text } = message;
    const request = new Subscription();
    this.running.set(conversationId, { key, request });
    request.add(
      this.api.send(conversationId, { clientMessageId: key, text }).subscribe({
        next: ({ id, seq, createdAt }) => {
          this.running.delete(conversationId);
          this.change(conversationId, (one) =>
            one.key === key
              ? { ...one, stored: { id, seq }, sentAt: createdAt, state: 'sent' }
              : one,
          );
          this.attempts.next({ conversationId, sent: true });
          this.next(conversationId);
        },
        error: (error: unknown) => {
          this.running.delete(conversationId);
          const onlyThis = refusals.includes(toAppError(error).kind);
          this.change(conversationId, (one) =>
            one.key === key || (!onlyThis && one.state === 'sending')
              ? { ...one, state: 'failed' }
              : one,
          );
          this.attempts.next({ conversationId, sent: false });
          this.next(conversationId);
        },
      }),
    );
  }

  private change(conversationId: string, to: (message: ShownMessage) => ShownMessage): void {
    this.entries.update((all) =>
      all.map((entry) =>
        entry.target.id === conversationId ? { ...entry, message: to(entry.message) } : entry,
      ),
    );
  }
}

/** The loaded messages with those of the outbox: first in the order of the server, then the ones without a place yet. */
export function withOutbox(
  loaded: readonly ShownMessage[],
  outbox: readonly ShownMessage[],
): ShownMessage[] {
  const known = new Set(loaded.map(({ key }) => key));
  const place = ({ stored }: ShownMessage) => stored?.seq ?? Number.MAX_SAFE_INTEGER;
  return [...loaded, ...outbox.filter(({ key }) => !known.has(key))].sort(
    (a, b) => place(a) - place(b),
  );
}
