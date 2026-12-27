import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Clipboard } from '@angular/cdk/clipboard';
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
  untracked,
  viewChild,
} from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuContent, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { RouterLink } from '@angular/router';
import { Message, MessagesApi, MessageState } from '../../api/messages-api';
import { SafetyApi } from '../../api/safety-api';
import { AppError } from '../../core/http/app-error';
import { OneAtATime } from '../../core/one-at-a-time';
import { PageTitle } from '../../core/page-title';
import { VisibleArea } from '../../core/visible-area';
import { Avatar } from '../../shared/avatar';
import { ConnectionStatus } from '../../shared/connection-status';
import { ConfirmService } from '../../shared/dialog/confirm.service';
import { RelativeTimePipe } from '../../shared/relative-time';
import { LoadState } from '../../shared/states/load-state';
import { Toasts } from '../../shared/toasts';
import { Composer } from './composer';
import { Conversations } from './conversations';
import { byDay } from './message-days';
import { Outbox, withOutbox } from './outbox';

@Component({
  selector: 'app-conversation-page',
  imports: [
    Avatar,
    Composer,
    ConnectionStatus,
    DatePipe,
    LoadState,
    MatButton,
    MatIcon,
    MatIconButton,
    MatMenu,
    MatMenuContent,
    MatMenuItem,
    MatMenuTrigger,
    RelativeTimePipe,
    RouterLink,
  ],
  templateUrl: './conversation-page.html',
  styleUrl: './conversation-page.scss',
})
export class ConversationPage {
  private readonly api = inject(MessagesApi);
  private readonly safety = inject(SafetyApi);
  private readonly outbox = inject(Outbox);
  private readonly conversations = inject(Conversations);
  private readonly confirm = inject(ConfirmService);
  private readonly toasts = inject(Toasts);
  private readonly clipboard = inject(Clipboard);
  private readonly once = new OneAtATime();

  readonly conversationId = input.required<string>();

  protected readonly thread = rxResource({
    params: () => this.conversationId(),
    stream: ({ params }) => this.api.thread(params),
  });
  /** The messages of the server, without those that were deleted since. */
  private readonly loaded = linkedSignal<Message[]>(() =>
    this.thread.hasValue() ? this.thread.value().messages : [],
  );
  private readonly messages = computed(() =>
    withOutbox(this.loaded(), this.outbox.messages(this.conversationId())),
  );
  protected readonly days = computed(() => byDay(this.messages()));

  protected readonly stateTexts: Record<MessageState, string> = {
    sending: 'Sending',
    sent: 'Sent',
    delivered: 'Delivered',
    read: 'Read',
    failed: 'Not sent',
  };

  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');

  constructor() {
    const title = inject(PageTitle);
    effect(() =>
      title.set(
        this.thread.hasValue() ? `Messages with ${this.thread.value().knownAs}` : 'Conversation',
      ),
    );
    effect(() => {
      if (!this.thread.hasValue()) return;
      const { id, messages } = this.thread.value();
      untracked(() =>
        this.outbox.close(
          id,
          messages.map((message) => message.id),
        ),
      );
      // Reading is what opens the conversation, so everything that was loaded counts as read.
      this.api.markRead(id).subscribe({
        next: () => this.conversations.changed(),
        // The number stays as it is, and the next visit tries again.
        error: () => undefined,
      });
    });

    // Read aloud, because the state of a message is only a small text on the screen. The announcer also repeats a text.
    const announcer = inject(LiveAnnouncer);
    this.outbox.attempts.pipe(takeUntilDestroyed()).subscribe(({ conversationId, sent }) => {
      if (conversationId !== this.conversationId()) return;
      void announcer.announce(sent ? 'Message sent' : 'Message not sent');
    });

    // The newest message is at the end. That is where the page starts, and where it stays when the keyboard opens.
    const visible = inject(VisibleArea);
    afterRenderEffect(() => {
      this.messages();
      visible.height();
      const element = this.scroller()?.nativeElement;
      if (element) element.scrollTop = element.scrollHeight;
    });
  }

  protected write(text: string): void {
    if (this.thread.hasValue()) this.outbox.write(this.thread.value(), text);
  }

  protected tryAgain(): void {
    this.outbox.sendAll(this.conversationId());
  }

  protected copy({ text }: Message): void {
    if (this.clipboard.copy(text)) this.toasts.done('Message copied');
    else this.toasts.failed(new AppError('unexpected', 'The browser does not allow copying.'));
  }

  protected async delete(message: Message): Promise<void> {
    const conversationId = this.conversationId();
    const confirmed = await this.confirm.ask({
      title: 'Delete this message?',
      text:
        message.order === null
          ? 'It was not sent.'
          : 'It disappears for you. The other person still sees it.',
      confirm: 'Delete message',
      danger: true,
    });
    // An unsent one may have been sent while the question was open, and is then deleted like every other.
    if (!confirmed || this.outbox.takeBack(conversationId, message.id)) return;
    this.once
      .run(message.id, () => this.api.delete(conversationId, message.id))
      .subscribe({
        next: () => {
          this.loaded.update((all) => all.filter((one) => one.id !== message.id));
          this.outbox.close(conversationId, [message.id]);
          this.conversations.changed();
        },
        error: (error: unknown) => this.toasts.failed(error),
      });
  }

  protected unblock(memberId: string): void {
    this.once
      .run(memberId, () => this.safety.unblock(memberId))
      .subscribe({
        next: () => {
          this.thread.reload();
          this.conversations.changed();
        },
        error: (error: unknown) => this.toasts.failed(error),
      });
  }
}
