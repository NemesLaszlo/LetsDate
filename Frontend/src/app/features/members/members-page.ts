import { Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { Router } from '@angular/router';
import { MembersApi } from '../../api/members-api';
import { MemberOrder, MemberQuery } from '../../api/models';
import { lastValue } from '../../shared/last-value';
import { MemberGrid } from '../../shared/member/member-grid';
import { Paginator } from '../../shared/paginator';
import { LoadState } from '../../shared/states/load-state';
import { StatePanel } from '../../shared/states/state-panel';
import { MemberFilter } from './member-filter';
import { countFilters, defaultQuery, readQuery, writeQuery } from './member-query';

@Component({
  selector: 'app-members-page',
  imports: [
    LoadState,
    MatButton,
    MatIcon,
    MatMenu,
    MatMenuItem,
    MatMenuTrigger,
    MemberFilter,
    MemberGrid,
    Paginator,
    StatePanel,
  ],
  templateUrl: './members-page.html',
  styleUrl: './members-page.scss',
})
export class MembersPage {
  private readonly api = inject(MembersApi);
  private readonly router = inject(Router);

  // The filter is in the address, so that the back button and a link keep it.
  readonly gender = input<string>();
  readonly minAge = input<string>();
  readonly maxAge = input<string>();
  readonly orderBy = input<string>();
  readonly page = input<string>();

  protected readonly query = computed(() =>
    readQuery({
      gender: this.gender(),
      minAge: this.minAge(),
      maxAge: this.maxAge(),
      orderBy: this.orderBy(),
      page: this.page(),
    }),
  );
  protected readonly members = rxResource({
    params: () => this.query(),
    stream: ({ params }) => this.api.search(params),
  });
  protected readonly shown = lastValue(this.members);

  protected readonly orders: { value: MemberOrder; label: string }[] = [
    { value: 'lastActive', label: 'Last active' },
    { value: 'created', label: 'Newest members' },
  ];
  protected readonly orderLabel = computed(
    () => this.orders.find((order) => order.value === this.query().orderBy)?.label,
  );
  protected readonly filterCount = computed(() => countFilters(this.query()));
  /** Only for phones, where the filter is closed at first. */
  protected readonly filterOpen = signal(false);

  protected change(query: MemberQuery): void {
    this.filterOpen.set(false);
    void this.router.navigate([], { queryParams: writeQuery(query) });
  }

  protected reset(): void {
    this.change({ ...defaultQuery, orderBy: this.query().orderBy });
  }
}
