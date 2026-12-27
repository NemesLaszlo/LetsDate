import { inject, Injectable, linkedSignal } from '@angular/core';
import { Subject, Subscription } from 'rxjs';
import { Conversation, Message, MessagesApi } from '../../api/messages-api';
import { ErrorKind, toAppError } from '../../core/http/app-error';
import { newId } from '../../core/new-id';
import { Session } from '../../core/session';

/** With whom a message was written, so that the list can show a conversation that the server does not know yet. */
export type Partner = Pick<Conversation, 'id' | 'knownAs' | 'photoUrl' | 'online'>;

export interface Entry {
  partner: Partner;
  /** Its id never changes. The server knows it by that when it is sent again. */
  message: Message;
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
  private readonly running = new Map<string, { messageId: string; request: Subscription }>();

  readonly all = this.entries.asReadonly();
  /** Reports every attempt that ended. */
  readonly attempts = new Subject<{ conversationId: string; sent: boolean }>();

  /** The messages of one conversation, those that are sent by now included. */
  messages(conversationId: string): Message[] {
    return this.entries()
      .filter(({ partner }) => partner.id === conversationId)
      .map(({ message }) => message);
  }

  write(partner: Partner, text: string): void {
    const message: Message = {
      id: newId(),
      order: null,
      mine: true,
      text,
      sentAt: new Date(),
      state: 'sending',
    };
    this.entries.update((all) => [...all, { partner, message }]);
    this.sendAll(partner.id);
  }

  /** Sends everything in this conversation that is not sent yet, the oldest first. */
  sendAll(conversationId: string): void {
    this.change(conversationId, (message) =>
      message.state === 'failed' ? { ...message, state: 'sending' } : message,
    );
    this.next(conversationId);
  }

  /** Takes a message back that is not sent yet, and stops sending it. False when the server already has it. */
  takeBack(conversationId: string, messageId: string): boolean {
    const message = this.messages(conversationId).find(({ id }) => id === messageId);
    if (!message || message.order !== null) return false;
    this.close(conversationId, [messageId]);
    if (this.running.get(conversationId)?.messageId === messageId) {
      this.running.get(conversationId)?.request.unsubscribe();
      this.running.delete(conversationId);
      this.next(conversationId);
    }
    return true;
  }

  /** These messages are in the loaded conversation, or deleted, so the outbox is done with them. */
  close(conversationId: string, messageIds: readonly string[]): void {
    this.entries.update((all) =>
      all.filter(
        ({ partner, message }) => partner.id !== conversationId || !messageIds.includes(message.id),
      ),
    );
  }

  private next(conversationId: string): void {
    if (this.running.has(conversationId)) return;
    const message = this.messages(conversationId).find(
      ({ order, state }) => order === null && state === 'sending',
    );
    if (!message) return;

    const request = new Subscription();
    this.running.set(conversationId, { messageId: message.id, request });
    request.add(
      this.api.send(conversationId, message).subscribe({
        next: (stored) => {
          this.running.delete(conversationId);
          this.change(conversationId, (one) => (one.id === message.id ? stored : one));
          this.attempts.next({ conversationId, sent: true });
          this.next(conversationId);
        },
        error: (error: unknown) => {
          this.running.delete(conversationId);
          const onlyThis = refusals.includes(toAppError(error).kind);
          this.change(conversationId, (one) =>
            one.id === message.id || (!onlyThis && one.state === 'sending')
              ? { ...one, state: 'failed' }
              : one,
          );
          this.attempts.next({ conversationId, sent: false });
          this.next(conversationId);
        },
      }),
    );
  }

  private change(conversationId: string, to: (message: Message) => Message): void {
    this.entries.update((all) =>
      all.map((entry) =>
        entry.partner.id === conversationId ? { ...entry, message: to(entry.message) } : entry,
      ),
    );
  }
}

/** The loaded messages with those of the outbox: first in the order of the server, then the ones without a place yet. */
export function withOutbox(loaded: readonly Message[], outbox: readonly Message[]): Message[] {
  const known = new Set(loaded.map(({ id }) => id));
  const place = ({ order }: Message) => order ?? Number.MAX_SAFE_INTEGER;
  return [...loaded, ...outbox.filter(({ id }) => !known.has(id))].sort(
    (a, b) => place(a) - place(b),
  );
}
