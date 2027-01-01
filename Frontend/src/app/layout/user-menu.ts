import { Component, computed, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatDivider } from '@angular/material/divider';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { RouterLink } from '@angular/router';
import { OpenWork } from '../core/open-work';
import { Session } from '../core/session';
import { Theme, ThemeChoice } from '../core/theme';
import { Avatar } from '../shared/avatar';
import { Badge } from '../shared/badge';
import { ChoiceItem } from '../shared/choice';
import { SignOut } from '../shared/sign-out';
import { Area, areas, moderation, openPages } from './areas';

/** Behind the own picture: everything that is not about other members. */
@Component({
  selector: 'app-user-menu',
  imports: [
    Avatar,
    Badge,
    ChoiceItem,
    MatButton,
    MatDivider,
    MatIcon,
    MatMenu,
    MatMenuItem,
    MatMenuTrigger,
    RouterLink,
  ],
  template: `
    @if (session.user(); as user) {
      <button
        matButton
        type="button"
        class="trigger"
        [attr.aria-label]="'Menu of ' + user.displayName + (work() ? ', ' + workText() : '')"
        [matMenuTriggerFor]="menu"
      >
        <span class="inside">
          <span class="picture">
            <app-avatar [name]="user.displayName" [photoUrl]="user.photoUrl" [size]="32" />
            @if (work()) {
              <app-badge class="corner" [count]="work()" />
            }
          </span>
          <span class="name">{{ user.displayName }}</span>
        </span>
      </button>
      <mat-menu #menu="matMenu" xPosition="before">
        @if (user.profileComplete) {
          <a mat-menu-item routerLink="/profile">
            <mat-icon svgIcon="person" />
            <span>Your profile</span>
          </a>
        }
        <a mat-menu-item routerLink="/account">
          <mat-icon svgIcon="account" />
          <span>Your account</span>
        </a>
        @if (areas().length > 0) {
          <mat-divider />
        }
        @for (area of areas(); track area.path) {
          <a mat-menu-item [routerLink]="area.path">
            <mat-icon [svgIcon]="area.icon" />
            <span class="entry">
              {{ area.title }}
              @if (area === moderation && work()) {
                <app-badge [count]="work()" />
                <span class="visually-hidden">{{ workText() }}</span>
              }
            </span>
          </a>
        }
        <mat-divider />
        @for (choice of themes; track choice.value) {
          <button
            mat-menu-item
            type="button"
            appChoice
            [chosen]="theme.choice() === choice.value"
            (click)="theme.choose(choice.value)"
          >
            {{ choice.label }}
          </button>
        }
        <mat-divider />
        <button mat-menu-item type="button" (click)="signOut.run()">
          <mat-icon svgIcon="sign-out" />
          <span>Sign out</span>
        </button>
      </mat-menu>
    }
  `,
  styles: `
    .trigger {
      min-width: 44px;
      padding: 0 0.375rem;
    }
    .inside,
    .entry {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .picture {
      position: relative;
      display: flex;
    }
    // Below this width, the room is needed for the navigation and the state of the connection.
    @media (max-width: 959.98px) {
      .name {
        display: none;
      }
    }
    .name {
      max-width: 12rem;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
  `,
})
export class UserMenu {
  protected readonly session = inject(Session);
  protected readonly theme = inject(Theme);
  protected readonly signOut = inject(SignOut);

  /** Those with a page that the user may open. */
  protected readonly areas = computed(() =>
    areas.filter((area) => openPages(area, this.session.user()).length > 0),
  );
  protected readonly moderation: Area = moderation;

  /** Photos and reports that wait. It stays 0 for people who may not review them. */
  protected readonly work = inject(OpenWork).count;
  protected readonly workText = computed(() => `${this.work()} to review`);

  protected readonly themes: { value: ThemeChoice; label: string }[] = [
    { value: 'system', label: 'System colors' },
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
  ];
}
