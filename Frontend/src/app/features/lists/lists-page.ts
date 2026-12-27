import { Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { Router, RouterLink } from '@angular/router';
import { MembersApi } from '../../api/members-api';
import { LikeList } from '../../api/models';
import { numberIn } from '../../core/number-in';
import { lastValue } from '../../shared/last-value';
import { MemberGrid } from '../../shared/member/member-grid';
import { Paginator } from '../../shared/paginator';
import { LoadState } from '../../shared/states/load-state';
import { StatePanel } from '../../shared/states/state-panel';
import { Tab, TabBar } from '../../shared/tab-bar';

@Component({
  selector: 'app-lists-page',
  imports: [LoadState, MatButton, MemberGrid, Paginator, RouterLink, StatePanel, TabBar],
  template: `
    <h1>Lists</h1>
    <app-tab-bar label="Lists" param="show" [tabs]="tabs" [selected]="list()">
      <app-load-state [of]="members" [hasOld]="!!shown()" />
      @if (shown(); as result) {
        @if (result.items.length > 0) {
          <app-member-grid [members]="result.items" [attr.aria-busy]="members.isLoading()" />
          <app-paginator
            [page]="result.page"
            [pageSize]="result.pageSize"
            [total]="result.total"
            (pageChange)="goTo($event)"
          />
        } @else if (list() === 'liked') {
          <app-state-panel
            heading="You like nobody yet"
            text="Press the heart of a member, and you will find them here."
          >
            <a matButton="outlined" routerLink="/members">Look at members</a>
          </app-state-panel>
        } @else {
          <app-state-panel
            heading="Nobody likes you yet"
            text="A photo and a few sentences about you help others to find you."
          >
            <a matButton="outlined" routerLink="/profile">Edit your profile</a>
          </app-state-panel>
        }
      }
    </app-tab-bar>
  `,
  styles: `
    h1 {
      margin-bottom: 0.5rem;
    }
    app-paginator {
      display: block;
      margin-top: 1.5rem;
    }
  `,
})
export class ListsPage {
  private readonly api = inject(MembersApi);
  private readonly router = inject(Router);

  readonly show = input<string>();
  readonly page = input<string>();

  protected readonly tabs: Tab[] = [
    { id: 'liked', label: 'You like' },
    { id: 'liked-by', label: 'They like you' },
  ];
  protected readonly list = computed<LikeList>(() =>
    this.show() === 'liked-by' ? 'liked-by' : 'liked',
  );
  protected readonly members = rxResource({
    params: () => ({
      list: this.list(),
      page: numberIn(this.page(), 1, Number.MAX_SAFE_INTEGER, 1),
    }),
    stream: ({ params }) => this.api.likes(params.list, params.page),
  });
  protected readonly shown = lastValue(this.members);

  protected goTo(page: number): void {
    void this.router.navigate([], {
      queryParams: { page: page === 1 ? null : page },
      queryParamsHandling: 'merge',
    });
  }
}
