import { DatePipe } from '@angular/common';
import {
  afterRenderEffect,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  linkedSignal,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { MembersApi } from '../../api/members-api';
import { MessagesApi } from '../../api/messages-api';
import { Message, MessageState } from '../../api/models';
import { newId } from '../../core/new-id';
import { PageTitle } from '../../core/page-title';
import { Avatar } from '../../shared/avatar';
import { ConfirmService } from '../../shared/dialog/confirm.service';
import { RelativeTimePipe } from '../../shared/relative-time';
import { LoadState } from '../../shared/states/load-state';
import { Toasts } from '../../shared/toasts';
import { Composer } from './composer';
import { Conversations } from './conversations';
import { byDay } from './message-days';

@Component({
  selector: 'app-conversation-page',
  imports: [
    Avatar,
    Composer,
    DatePipe,
    LoadState,
    MatButton,
    MatIcon,
    MatIconButton,
    RelativeTimePipe,
    RouterLink,
  ],
  templateUrl: './conversation-page.html',
  styleUrl: './conversation-page.scss',
})
export class ConversationPage {
  private readonly api = inject(MessagesApi);
  private readonly members = inject(MembersApi);
  private readonly conversations = inject(Conversations);
  private readonly confirm = inject(ConfirmService);
  private readonly toasts = inject(Toasts);

  readonly conversationId = input.required<string>();

  protected readonly thread = rxResource({
    params: () => this.conversationId(),
    stream: ({ params }) => this.api.thread(params),
  });
  /** The loaded messages with those that were written since. */
  protected readonly messages = linkedSignal<Message[]>(() =>
    this.thread.hasValue() ? this.thread.value().messages : [],
  );
  protected readonly days = computed(() => byDay(this.messages()));

  protected readonly stateTexts: Record<MessageState, string> = {
    sending: 'Sending',
    sent: 'Sent',
    delivered: 'Delivered',
    read: 'Read',
    failed: 'Not sent',
  };
  /** Read aloud after sending, because the state is only a small text on the screen. */
  protected readonly announcement = signal('');

  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');

  constructor() {
    const title = inject(PageTitle);
    effect(() => {
      if (this.thread.hasValue()) title.set(`Messages with ${this.thread.value().knownAs}`);
    });
    // Reading is what opens the conversation, so everything that was loaded counts as read.
    effect(() => {
      if (!this.thread.hasValue()) return;
      const id = untracked(this.conversationId);
      this.api.markRead(id).subscribe({
        next: () => this.conversations.changed(),
        // The number stays as it is, and the next visit tries again.
        error: () => undefined,
      });
    });
    // The newest message is at the end, and that is where the page starts.
    afterRenderEffect(() => {
      this.messages();
      const element = this.scroller()?.nativeElement;
      if (element) element.scrollTop = element.scrollHeight;
    });
  }

  protected write(text: string): void {
    const message: Message = {
      id: newId(),
      mine: true,
      text,
      sentAt: new Date(),
      state: 'sending',
    };
    this.messages.update((all) => [...all, message]);
    this.send(message);
  }

  /** Also used to try again: the id stays the same, so the message is never there twice. */
  protected send(message: Message): void {
    const id = this.conversationId();
    this.setState(message.id, 'sending');
    this.api.send(id, message).subscribe({
      next: ({ state }) => {
        this.setState(message.id, state);
        this.announcement.set('Message sent');
        this.conversations.changed();
      },
      error: () => {
        this.setState(message.id, 'failed');
        this.announcement.set('Message not sent');
      },
    });
  }

  protected async delete(message: Message): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: 'Delete this message?',
      text: 'It disappears for you. The other person still sees it.',
      confirm: 'Delete message',
      danger: true,
    });
    if (!confirmed) return;
    this.api.delete(this.conversationId(), message.id).subscribe({
      next: () => {
        this.messages.update((all) => all.filter((one) => one.id !== message.id));
        this.conversations.changed();
      },
      error: (error: unknown) => this.toasts.failed(error),
    });
  }

  protected unblock(memberId: string): void {
    this.members.unblock(memberId).subscribe({
      next: () => {
        this.thread.reload();
        this.conversations.changed();
      },
      error: (error: unknown) => this.toasts.failed(error),
    });
  }

  private setState(id: string, state: MessageState): void {
    this.messages.update((all) => all.map((one) => (one.id === id ? { ...one, state } : one)));
  }
}
