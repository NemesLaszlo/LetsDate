import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, linkedSignal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { MembersApi } from '../../api/members-api';
import { PageTitle } from '../../core/page-title';
import { Session } from '../../core/session';
import { OpenConversation } from '../../shared/member/open-conversation';
import { PhotoGrid } from '../../shared/member/photo-grid';
import { RelativeTimePipe } from '../../shared/relative-time';
import { LoadState } from '../../shared/states/load-state';
import { StatePanel } from '../../shared/states/state-panel';
import { Tab, TabBar, tabOrFirst } from '../../shared/tab-bar';
import { Toasts } from '../../shared/toasts';

@Component({
  selector: 'app-member-page',
  imports: [
    DatePipe,
    LoadState,
    MatButton,
    MatIcon,
    PhotoGrid,
    RelativeTimePipe,
    RouterLink,
    StatePanel,
    TabBar,
  ],
  templateUrl: './member-page.html',
  styleUrl: './member-page.scss',
})
export class MemberPage {
  private readonly api = inject(MembersApi);
  private readonly session = inject(Session);
  protected readonly conversation = inject(OpenConversation);
  private readonly toasts = inject(Toasts);

  readonly id = input.required<string>();
  readonly tab = input<string>();

  protected readonly member = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.api.get(params),
  });
  protected readonly liked = linkedSignal(
    () => this.member.hasValue() && this.member.value().liked,
  );
  protected readonly isMe = computed(() => this.id() === this.session.user()?.id);

  protected readonly tabs: Tab[] = [
    { id: 'about', label: 'About' },
    { id: 'interests', label: 'Interests' },
    { id: 'photos', label: 'Photos' },
  ];
  protected readonly current = computed(() => tabOrFirst(this.tabs, this.tab()));

  constructor() {
    const title = inject(PageTitle);
    effect(() => title.set(this.member.hasValue() ? this.member.value().knownAs : 'Member'));
  }

  protected like(liked: boolean): void {
    this.liked.set(liked);
    this.api.setLiked(this.id(), liked).subscribe({
      error: (error: unknown) => {
        this.liked.set(!liked);
        this.toasts.failed(error);
      },
    });
  }
}
