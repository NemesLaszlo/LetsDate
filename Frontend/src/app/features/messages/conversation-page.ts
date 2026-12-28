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
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuContent, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Message, MessagesApi, MessagesPart } from '../../api/messages-api';
import { SafetyApi } from '../../api/safety-api';
import { AppError } from '../../core/http/app-error';
import { OneAtATime } from '../../core/one-at-a-time';
import { PageTitle } from '../../core/page-title';
import { Presence } from '../../core/presence';
import { VisibleArea } from '../../core/visible-area';
import { Avatar } from '../../shared/avatar';
import { ConnectionStatus } from '../../shared/connection-status';
import { ConfirmService } from '../../shared/dialog/confirm.service';
import { PhotoUrlPipe } from '../../shared/photo-url';
import { RelativeTimePipe } from '../../shared/relative-time';
import { LoadState } from '../../shared/states/load-state';
import { Toasts } from '../../shared/toasts';
import { Composer } from './composer';
import { Conversations } from './conversations';
import { byDay } from './message-days';
import { NeedsMatch } from './needs-match';
import { Outbox, withOutbox } from './outbox';
import { isMine, MessageState, ShownMessage, toShown } from './shown-message';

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
    NeedsMatch,
    PhotoUrlPipe,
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
  private readonly allPresence = inject(Presence);
  private readonly clipboard = inject(Clipboard);
  private readonly once = new OneAtATime();

  readonly conversationId = input.required<string>();

  /** The conversation with its newest messages. */
  protected readonly thread = rxResource({
    params: () => this.conversationId(),
    stream: ({ params }) =>
      forkJoin({ conversation: this.api.conversation(params), newest: this.api.messages(params) }),
  });
  protected readonly conversation = computed(() =>
    this.thread.hasValue() ? this.thread.value().conversation : undefined,
  );
  /** The messages of the server: with the older ones that were asked for, and without those that were deleted since. */
  protected readonly loaded = linkedSignal<MessagesPart>(() =>
    this.thread.hasValue() ? this.thread.value().newest : { messages: [], hasMore: false },
  );
  private readonly messages = computed(() => {
    const conversation = this.conversation();
    if (!conversation) return [];
    const loaded = this.loaded().messages.map((message) => toShown(message, conversation));
    return withOutbox(loaded, this.outbox.messages(conversation.id));
  });
  protected readonly days = computed(() => byDay(this.messages()));

  protected readonly stateTexts: Record<MessageState, string> = {
    sending: 'Sending',
    sent: 'Sent',
    delivered: 'Delivered',
    read: 'Read',
    failed: 'Not sent',
  };

  protected readonly presence = computed(() => {
    const conversation = this.conversation();
    return conversation && this.allPresence.of(conversation.member.id);
  });

  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  protected readonly isLoadingOlder = signal(false);
  /** How far the text on the screen is from the end, while older messages come in above it. */
  private fromEnd = 0;

  constructor() {
    this.allPresence.watch(() => {
      const conversation = this.conversation();
      return conversation ? [conversation.member.id] : [];
    });

    const title = inject(PageTitle);
    effect(() => {
      const conversation = this.conversation();
      title.set(conversation ? `Messages with ${conversation.member.knownAs}` : 'Conversation');
    });
    effect(() => {
      if (!this.thread.hasValue()) return;
      const {
        conversation: { id, member },
        newest: { messages },
      } = this.thread.value();
      const mine = messages.filter((message) => isMine(message, member));
      untracked(() =>
        this.outbox.close(
          id,
          mine.map(({ clientMessageId }) => clientMessageId),
        ),
      );
      const last = messages.at(-1);
      if (!last) return;
      // Reading is what opens the conversation, so everything that was loaded counts as read.
      this.api.markRead(id, last.seq).subscribe({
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
      if (element) element.scrollTop = element.scrollHeight - this.fromEnd;
      this.fromEnd = 0;
    });
  }

  protected write(text: string): void {
    const conversation = this.conversation();
    if (conversation) this.outbox.write(conversation, text);
  }

  /** `first` is the oldest message on the page. It is missing when the user has deleted all that were loaded. */
  protected showOlder(first: Message | undefined): void {
    if (this.isLoadingOlder()) return;
    this.isLoadingOlder.set(true);
    const id = this.conversationId();
    this.api.messages(id, first?.seq).subscribe({
      next: ({ messages, hasMore }) => {
        this.isLoadingOlder.set(false);
        // Somebody may have opened another conversation, or loaded this one again.
        if (id !== this.conversationId() || first?.id !== this.loaded().messages.at(0)?.id) return;
        const element = this.scroller()?.nativeElement;
        if (element) this.fromEnd = element.scrollHeight - element.scrollTop;
        this.loaded.update((now) => ({ messages: [...messages, ...now.messages], hasMore }));
        // The button that was pressed is somewhere else now, or gone.
        element?.focus({ preventScroll: true });
      },
      error: (error: unknown) => {
        this.isLoadingOlder.set(false);
        this.toasts.failed(error);
      },
    });
  }

  protected tryAgain(): void {
    this.outbox.sendAll(this.conversationId());
  }

  protected copy({ text }: ShownMessage): void {
    if (this.clipboard.copy(text)) this.toasts.done('Message copied');
    else this.toasts.failed(new AppError('unexpected', 'The browser does not allow copying.'));
  }

  protected async delete({ key, stored }: ShownMessage): Promise<void> {
    const conversationId = this.conversationId();
    const confirmed = await this.confirm.ask({
      title: 'Delete this message?',
      text:
        stored === null
          ? 'It was not sent.'
          : 'It disappears for you. The other person still sees it.',
      confirm: 'Delete message',
      danger: true,
    });
    // An unsent one may have been sent while the question was open, and is then deleted like every other.
    if (!confirmed || this.outbox.takeBack(conversationId, key)) return;
    const id = this.messages().find((one) => one.key === key)?.stored?.id;
    if (!id) return;
    this.once
      .run(id, () => this.api.delete(conversationId, id))
      .subscribe({
        next: () => {
          this.loaded.update(({ messages, hasMore }) => ({
            messages: messages.filter((one) => one.id !== id),
            hasMore,
          }));
          this.outbox.close(conversationId, [key]);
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
