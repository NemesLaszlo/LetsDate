import { Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatDivider } from '@angular/material/divider';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { Router, RouterLink } from '@angular/router';
import { Session } from '../core/session';
import { Theme, ThemeChoice } from '../core/theme';
import { Avatar } from '../shared/avatar';
import { Toasts } from '../shared/toasts';

@Component({
  selector: 'app-user-menu',
  imports: [
    Avatar,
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
        [attr.aria-label]="'Menu of ' + user.knownAs"
        [matMenuTriggerFor]="menu"
      >
        <span class="inside">
          <app-avatar [name]="user.knownAs" [photoUrl]="user.photoUrl" [size]="32" />
          <span class="name">{{ user.knownAs }}</span>
        </span>
      </button>
      <mat-menu #menu="matMenu" xPosition="before">
        <a mat-menu-item routerLink="/profile">
          <mat-icon svgIcon="person" />
          <span>Your profile</span>
        </a>
        <a mat-menu-item routerLink="/account">
          <mat-icon svgIcon="account" />
          <span>Your account</span>
        </a>
        <mat-divider />
        @for (choice of themes; track choice.value) {
          <button
            mat-menu-item
            type="button"
            role="menuitemradio"
            [attr.aria-checked]="theme.choice() === choice.value"
            (click)="theme.choose(choice.value)"
          >
            <mat-icon svgIcon="check" [class.off]="theme.choice() !== choice.value" />
            <span>{{ choice.label }}</span>
          </button>
        }
        <mat-divider />
        <button mat-menu-item type="button" (click)="signOut()">
          <mat-icon svgIcon="sign-out" />
          <span>Sign out</span>
        </button>
      </mat-menu>
    }
  `,
  styles: `
    .trigger {
      height: 44px;
      min-width: 44px;
      padding: 0 0.375rem;
    }
    .inside {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .off {
      visibility: hidden;
    }
    @media (max-width: 719.98px) {
      .name {
        display: none;
      }
    }
  `,
})
export class UserMenu {
  protected readonly session = inject(Session);
  protected readonly theme = inject(Theme);
  private readonly router = inject(Router);
  private readonly toasts = inject(Toasts);

  protected readonly themes: { value: ThemeChoice; label: string }[] = [
    { value: 'system', label: 'System colors' },
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
  ];

  protected signOut(): void {
    this.session
      .signOut()
      .then(() => this.router.navigateByUrl('/sign-in'))
      .catch((error: unknown) => this.toasts.failed(error));
  }
}
