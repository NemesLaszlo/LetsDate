import { Component, computed, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { Router } from '@angular/router';
import { MemberFilter, MemberOrder, MemberQuery, MembersApi } from '../../api/members-api';
import { countFilters, noFilter } from '../../dating/member-filter/member-filter';
import { MemberFilterForm } from '../../dating/member-filter/member-filter-form';
import { PreferredGender } from '../../dating/preferred-gender';
import { ChoiceItem } from '../../shared/choice';
import { lastValue } from '../../shared/last-value';
import { MemberGrid } from '../../shared/member/member-grid';
import { Paginator } from '../../shared/paginator';
import { LoadState } from '../../shared/states/load-state';
import { StatePanel } from '../../shared/states/state-panel';
import { readQuery, writeQuery } from './member-query';

@Component({
  selector: 'app-members-page',
  imports: [
    ChoiceItem,
    LoadState,
    MatButton,
    MatIcon,
    MatMenu,
    MatMenuItem,
    MatMenuTrigger,
    MemberFilterForm,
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
  protected readonly preferred = inject(PreferredGender);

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
    { value: 'LastActive', label: 'Last active' },
    { value: 'Created', label: 'Newest' },
  ];
  protected readonly orderLabel = computed(
    () => this.orders.find((order) => order.value === this.query().orderBy)?.label,
  );
  protected readonly noFilter = noFilter;
  protected readonly filterCount = computed(() => countFilters(this.query()));
  /** Only for phones, where the filter is closed at first. */
  protected readonly filterOpen = signal(false);
  private readonly toggle = viewChild.required('toggle', { read: ElementRef<HTMLElement> });

  protected apply(filter: MemberFilter): void {
    if (this.filterOpen()) {
      // The button that was pressed disappears with the filter, so the keyboard goes on where the filter was opened.
      this.toggle().nativeElement.focus();
      this.filterOpen.set(false);
    }
    this.change({ ...this.query(), ...filter, page: 1 });
  }

  protected change(query: MemberQuery): void {
    void this.router.navigate([], { queryParams: writeQuery(query) });
  }
}
