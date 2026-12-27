import { Component, computed, inject, input } from '@angular/core';
import { Session } from '../../core/session';
import { Tab, TabBar, tabOrFirst } from '../../shared/tab-bar';
import { AdminPhotos } from './admin-photos';
import { AdminUsers } from './admin-users';

const users: Tab = { id: 'users', label: 'Users' };
const photos: Tab = { id: 'photos', label: 'Photos to review' };

/** Administrators see both parts, moderators only the photos. */
@Component({
  selector: 'app-admin-page',
  imports: [AdminPhotos, AdminUsers, TabBar],
  template: `
    <h1>Admin</h1>
    <app-tab-bar label="Admin" [tabs]="tabs()" [selected]="tab()">
      @if (current() === 'users') {
        <app-admin-users />
      } @else {
        <app-admin-photos />
      }
    </app-tab-bar>
  `,
  styles: `
    h1 {
      margin-bottom: 0.5rem;
    }
  `,
})
export class AdminPage {
  private readonly session = inject(Session);
  readonly tab = input<string>();
  protected readonly tabs = computed(() =>
    this.session.hasRole('Admin') ? [users, photos] : [photos],
  );
  protected readonly current = computed(() => tabOrFirst(this.tabs(), this.tab()));
}
