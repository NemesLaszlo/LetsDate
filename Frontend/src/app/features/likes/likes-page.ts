import { Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { LikeList, LikesApi } from '../../api/likes-api';
import { numberIn } from '../../core/number-in';
import { lastValue } from '../../shared/last-value';
import { MemberGrid } from '../../shared/member/member-grid';
import { Paginator } from '../../shared/paginator';
import { LoadState } from '../../shared/states/load-state';
import { StatePanel } from '../../shared/states/state-panel';
import { Tab, TabBar, tabOrFirst } from '../../shared/tab-bar';

interface List extends Tab {
  list: LikeList;
  /** What the page says while the list is empty. */
  empty: string;
  hint: string;
}

@Component({
  selector: 'app-likes-page',
  imports: [LoadState, MatButton, MemberGrid, Paginator, RouterLink, StatePanel, TabBar],
  template: `
    <h1>Likes</h1>
    <app-tab-bar label="Likes" [tabs]="lists" [selected]="tab()">
      <app-load-state [of]="members" [hasOld]="!!shown()" />
      @if (shown(); as result) {
        @if (result.total > 0) {
          <app-member-grid [members]="result.items" [attr.aria-busy]="members.isLoading()" />
          <app-paginator [page]="result.page" [pageSize]="result.pageSize" [total]="result.total" />
        } @else {
          <app-state-panel [heading]="list().empty" [text]="list().hint">
            @if (list().list === 'LikedBy') {
              <a matButton="outlined" routerLink="/profile">Edit your profile</a>
            } @else {
              <a matButton="outlined" routerLink="/members">Look at members</a>
            }
          </app-state-panel>
        }
      }
    </app-tab-bar>
  `,
})
export class LikesPage {
  private readonly api = inject(LikesApi);

  // Both are in the address.
  readonly tab = input<string>();
  readonly page = input<string>();

  protected readonly lists: List[] = [
    {
      id: 'liked',
      list: 'Liked',
      label: 'You like',
      empty: 'You like nobody yet',
      hint: 'Press the heart of a member, and you will find them here.',
    },
    {
      id: 'liked-by',
      list: 'LikedBy',
      label: 'Like you',
      empty: 'Nobody likes you yet',
      hint: 'A photo and a few sentences about you help others to find you.',
    },
    {
      id: 'mutual',
      list: 'Mutual',
      label: 'Mutual',
      empty: 'No mutual likes yet',
      hint: 'When somebody whom you like also likes you, you will find them here.',
    },
  ];
  protected readonly list = computed(
    () => this.lists.find(({ id }) => id === tabOrFirst(this.lists, this.tab())) ?? this.lists[0],
  );
  protected readonly members = rxResource({
    params: () => ({
      list: this.list().list,
      page: numberIn(this.page(), 1, Number.MAX_SAFE_INTEGER, 1),
    }),
    stream: ({ params }) => this.api.list(params.list, params.page),
  });
  protected readonly shown = lastValue(this.members);
}
