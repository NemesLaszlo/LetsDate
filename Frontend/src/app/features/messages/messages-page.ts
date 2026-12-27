import { Component, computed, inject } from '@angular/core';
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
import { Avatar } from '../../shared/avatar';
import { Badge } from '../../shared/badge';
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

  protected readonly filters: { value: ConversationFilter; label: string; empty: string }[] = [
    { value: 'inbox', label: 'All', empty: 'No conversations yet' },
    { value: 'unread', label: 'Unread', empty: 'No unread messages' },
    { value: 'outbox', label: 'Not answered', empty: 'All your messages are answered' },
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

  protected emptyText(): string {
    return this.filters.find((one) => one.value === this.conversations.filter())?.empty ?? '';
  }
}
