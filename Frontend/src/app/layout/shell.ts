import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIcon } from '@angular/material/icon';
import {
  ActivatedRoute,
  ActivatedRouteSnapshot,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { PageFocus } from '../core/page-focus';
import { Session } from '../core/session';
import { Unread } from '../core/unread';
import { IconName } from '../shared/icons';
import { Brand } from './brand';
import { ConnectionStatus } from './connection-status';
import { UserMenu } from './user-menu';

interface NavigationItem {
  path: string;
  label: string;
  icon: IconName;
  activeIcon: IconName;
}

const items: NavigationItem[] = [
  { path: '/members', label: 'Members', icon: 'members', activeIcon: 'members-fill' },
  { path: '/lists', label: 'Lists', icon: 'like', activeIcon: 'like-fill' },
  { path: '/messages', label: 'Messages', icon: 'chat', activeIcon: 'chat-fill' },
];
const admin: NavigationItem = {
  path: '/admin',
  label: 'Admin',
  icon: 'admin',
  activeIcon: 'admin-fill',
};

/** The frame of the pages for members: a bar with the navigation at the top, on phones with the navigation at the bottom. */
@Component({
  selector: 'app-shell',
  imports: [Brand, ConnectionStatus, MatIcon, RouterLink, RouterLinkActive, RouterOutlet, UserMenu],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
  host: { '[class.fill]': 'fill()' },
})
export class Shell {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly session = inject(Session);
  private readonly pageFocus = inject(PageFocus);
  protected readonly unread = inject(Unread);

  protected readonly items = computed(() =>
    this.session.canModerate() ? [...items, admin] : items,
  );

  /** On phones, a page with `data: { fill: true }` gets the whole height below the bar, without the navigation. */
  protected readonly fill = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      startWith(null),
      map(() => this.deepest().data['fill'] === true),
    ),
    { requireSync: true },
  );

  constructor() {
    this.unread.refresh();
  }

  protected skip(event: Event): void {
    event.preventDefault();
    this.pageFocus.focusPage();
  }

  private deepest(): ActivatedRouteSnapshot {
    let route = this.route.snapshot;
    while (route.firstChild) route = route.firstChild;
    return route;
  }
}
