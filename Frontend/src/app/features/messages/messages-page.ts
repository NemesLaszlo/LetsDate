import {
  afterRenderEffect,
  Component,
  computed,
  ElementRef,
  inject,
  linkedSignal,
  viewChildren,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import {
  ActivatedRoute,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { ConversationFilter } from '../../api/messages-api';
import { Presence } from '../../core/presence';
import { Avatar } from '../../shared/avatar';
import { Badge } from '../../shared/badge';
import { PhotoUrlPipe } from '../../shared/photo-url';
import { RelativeTimePipe } from '../../shared/relative-time';
import { LoadState } from '../../shared/states/load-state';
import { StatePanel } from '../../shared/states/state-panel';
import { Conversations } from './conversations';

/** The list of conversations and, next to it, the open one. On phones only one of the two is visible. */
@Component({
  selector: 'app-messages-page',
  imports: [
    Avatar,
    Badge,
    LoadState,
    MatButton,
    MatButtonToggle,
    MatButtonToggleGroup,
    PhotoUrlPipe,
    RelativeTimePipe,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    StatePanel,
  ],
  providers: [Conversations],
  templateUrl: './messages-page.html',
  styleUrl: './messages-page.scss',
  host: { '[class.open]': 'open()', '[class.empty]': 'empty() && !open()' },
})
export class MessagesPage {
  private readonly route = inject(ActivatedRoute);
  protected readonly conversations = inject(Conversations);
  protected readonly presence = inject(Presence);

  protected readonly filters: { value: ConversationFilter; label: string; empty: string }[] = [
    { value: 'Inbox', label: 'Inbox', empty: 'No messages yet' },
    { value: 'Unread', label: 'Unread', empty: 'No unread messages' },
    { value: 'Outbox', label: 'Outbox', empty: 'You have not written to anybody yet' },
  ];

  /** A conversation is open. */
  protected readonly open = toSignal(
    inject(Router).events.pipe(
      filter((event) => event instanceof NavigationEnd),
      startWith(null),
      map(() => this.route.snapshot.firstChild !== null),
    ),
    { requireSync: true },
  );

  /** There is nothing to choose from, so the page has only the one column. */
  protected readonly empty = computed(() => this.conversations.shown()?.length === 0);

  private readonly rows = viewChildren('row', { read: ElementRef<HTMLElement> });
  /** The row where the keyboard goes on after "Show more", which moves down or disappears. */
  private readonly focusAt = linkedSignal<string, number | null>({
    source: this.conversations.filter,
    computation: () => null,
  });

  constructor() {
    this.presence.watch(() => this.conversations.shown()?.map(({ member }) => member.id) ?? []);
    afterRenderEffect(() => {
      const row = this.focusAt();
      const element = row === null ? undefined : this.rows().at(row);
      if (!element) return;
      element.nativeElement.focus();
      this.focusAt.set(null);
    });
  }

  protected showMore(): void {
    this.focusAt.set(this.conversations.shown()?.length ?? 0);
    this.conversations.showMore();
  }

  protected emptyText(): string {
    return this.filters.find((one) => one.value === this.conversations.filter())?.empty ?? '';
  }
}
