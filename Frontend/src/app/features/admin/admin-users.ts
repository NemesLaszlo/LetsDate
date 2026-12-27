import { Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { debounce, form } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { AdminApi } from '../../api/admin-api';
import { Role, UserAccount, UserQuery } from '../../api/models';
import { Avatar } from '../../shared/avatar';
import { TextField } from '../../shared/form/text-field';
import { lastValue } from '../../shared/last-value';
import { Paginator } from '../../shared/paginator';
import { LoadState } from '../../shared/states/load-state';
import { StatePanel } from '../../shared/states/state-panel';
import { Toasts } from '../../shared/toasts';
import { RolesDialog } from './roles-dialog';

@Component({
  selector: 'app-admin-users',
  imports: [Avatar, LoadState, MatButton, Paginator, StatePanel, TextField],
  templateUrl: './admin-users.html',
  styleUrl: './admin-users.scss',
})
export class AdminUsers {
  private readonly api = inject(AdminApi);
  private readonly dialog = inject(MatDialog);
  private readonly toasts = inject(Toasts);

  private readonly filter = signal<Omit<UserQuery, 'page'>>({ search: '' });
  protected readonly form = form(this.filter, (path) => debounce(path.search, 300));
  /** Starts again at 1 with every change of the filter. */
  private readonly page = signal<{ filter: unknown; page: number }>({ filter: null, page: 1 });

  protected readonly users = rxResource({
    params: (): UserQuery => {
      const [filter, { filter: forFilter, page }] = [this.filter(), this.page()];
      return { ...filter, page: forFilter === filter ? page : 1 };
    },
    stream: ({ params }) => this.api.users(params),
  });
  protected readonly shown = lastValue(this.users);

  protected goTo(page: number): void {
    this.page.set({ filter: this.filter(), page });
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
    this.api.setRoles(user.id, roles).subscribe({
      next: () => {
        this.users.reload();
        this.toasts.done(`Roles of ${user.knownAs} saved`);
      },
      error: (error: unknown) => this.toasts.failed(error),
    });
  }
}
