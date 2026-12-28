import { Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { Router } from '@angular/router';
import { MemberFilterDialogComponent } from '@components/common/member-filter-dialog/member-filter-dialog.component';
import { MemberFilterDialogData } from '@components/common/member-filter-dialog/member-filter-dialog-data';
import { describeFilter } from '@helpers/describe-filter';
import { MemberFilterOptionsService } from '@services/members/member-filter-options.service';
import { MemberFilter, MemberOrder, MemberQuery, MembersApi } from '../../api/members-api';
import { PageFocus } from '../../core/page-focus';
import { countFilters, noFilter } from '../../dating/member-filter/member-filter';
import { ChoiceItem } from '../../shared/choice';
import { anyCountry } from '../../shared/country/countries';
import { Dialogs } from '../../shared/dialog/dialogs';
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
    MemberGrid,
    Paginator,
    StatePanel,
  ],
  templateUrl: './members-page.html',
  styleUrl: './members-page.scss',
  providers: [MemberFilterOptionsService],
})
export class MembersPage {
  private readonly api = inject(MembersApi);
  private readonly router = inject(Router);
  private readonly dialogs = inject(Dialogs);
  private readonly pageFocus = inject(PageFocus);
  private readonly options = inject(MemberFilterOptionsService);

  // The filter is in the address, so that the back button and a link keep it.
  readonly country = input<string>();
  readonly gender = input<string>();
  readonly minAge = input<string>();
  readonly maxAge = input<string>();
  readonly lookingFor = input<string>();
  readonly interests = input<string>();
  readonly orderBy = input<string>();
  readonly page = input<string>();

  protected readonly query = computed(() =>
    readQuery({
      country: this.country(),
      gender: this.gender(),
      minAge: this.minAge(),
      maxAge: this.maxAge(),
      lookingFor: this.lookingFor(),
      interests: this.interests(),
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
  protected readonly filterCount = computed(() => countFilters(this.query()));
  protected readonly filterText = computed(() => {
    const start = this.options.start();
    return start && describeFilter(this.query(), start, this.options.interests());
  });
  protected readonly isAnyCountry = computed(() => this.query().country === anyCountry);

  protected async openFilter(): Promise<void> {
    const filter = await this.dialogs.open<MemberFilter, MemberFilterDialogData>(
      MemberFilterDialogComponent,
      {
        data: { filter: this.query(), options: this.options },
        width: '26rem',
        autoFocus: 'dialog',
      },
    );
    if (filter) this.change({ ...this.query(), ...filter, page: 1 });
  }

  protected resetFilter(): void {
    this.widen(noFilter);
  }

  protected showAllCountries(): void {
    this.widen({ country: anyCountry });
  }

  protected change(query: MemberQuery): void {
    void this.router.navigate([], { queryParams: writeQuery(query) });
  }

  private widen(filter: Partial<MemberFilter>): void {
    this.change({ ...this.query(), ...filter, page: 1 });
    // The button that was pressed goes away with the next answer.
    this.pageFocus.focusPage();
  }
}
