import { Component, computed, effect, inject, input, linkedSignal, untracked } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { debounce, form } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { Role } from '../../api/account-api';
import { UserAccount, UserQuery, UsersApi } from '../../api/users-api';
import { numberIn } from '../../core/number-in';
import { OneAtATime } from '../../core/one-at-a-time';
import { Avatar } from '../../shared/avatar';
import { TextField } from '../../shared/form/text-field';
import { lastValue } from '../../shared/last-value';
import { Paginator } from '../../shared/paginator';
import { LoadState } from '../../shared/states/load-state';
import { StatePanel } from '../../shared/states/state-panel';
import { Toasts } from '../../shared/toasts';
import { RolesDialog } from './roles-dialog';

@Component({
  selector: 'app-users-page',
  imports: [Avatar, LoadState, MatButton, Paginator, StatePanel, TextField],
  templateUrl: './users-page.html',
  styleUrl: './users-page.scss',
})
export class UsersPage {
  private readonly api = inject(UsersApi);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly toasts = inject(Toasts);
  private readonly once = new OneAtATime();

  // Both are in the address, so that a link, a reload and the back button keep them.
  readonly search = input<string>();
  readonly page = input<string>();

  private readonly query = computed<UserQuery>(() => ({
    search: this.search() ?? '',
    page: numberIn(this.page(), 1, Number.MAX_SAFE_INTEGER, 1),
  }));
  /** What is in the field. The address has it without the spaces at the ends, which must not vanish while somebody types. */
  private readonly typed = linkedSignal<string, { search: string }>({
    source: () => this.query().search,
    computation: (search, before) =>
      before?.value.search.trim() === search ? before.value : { search },
  });
  /** The search follows the typing after a short pause. */
  protected readonly form = form(this.typed, (path) => debounce(path.search, 300));

  protected readonly users = rxResource({
    params: () => this.query(),
    stream: ({ params }) => this.api.search(params),
  });
  protected readonly shown = lastValue(this.users);

  constructor() {
    effect(() => {
      const search = this.typed().search.trim();
      if (search === untracked(this.query).search) return;
      void this.router.navigate([], {
        queryParams: { search: search || null, page: null },
        queryParamsHandling: 'merge',
        // Not a step in the history for every pause while typing.
        replaceUrl: true,
      });
    });
  }

  protected editRoles(user: UserAccount): void {
    this.dialog
      .open<RolesDialog, UserAccount, Role[]>(RolesDialog, { data: user, width: '24rem' })
      .afterClosed()
      .subscribe((roles) => {
        if (roles) this.save(user, roles);
      });
  }

  private save(user: UserAccount, roles: Role[]): void {
    this.once
      .run(user.id, () => this.api.setRoles(user.id, roles))
      .subscribe({
        next: () => {
          this.users.reload();
          this.toasts.done(`Roles of ${user.displayName} saved`);
        },
        error: (error: unknown) => this.toasts.failed(error),
      });
  }
}
