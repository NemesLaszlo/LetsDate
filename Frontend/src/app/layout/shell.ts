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
import { AppInfo, homePath } from '../core/app-info';
import { OpenWork } from '../core/open-work';
import { PageFocus } from '../core/page-focus';
import { Session } from '../core/session';
import { Unread } from '../core/unread';
import { Badge } from '../shared/badge';
import { ConnectionStatus } from '../shared/connection-status';
import { Brand } from './brand';
import { mainNavigation } from './navigation';
import { UserMenu } from './user-menu';

/** The frame of the pages for signed-in people: a bar with the navigation at the top, on phones at the bottom. */
@Component({
  selector: 'app-shell',
  imports: [
    Badge,
    Brand,
    ConnectionStatus,
    MatIcon,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    UserMenu,
  ],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
  host: { '[class.fill]': 'fill()' },
})
export class Shell {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly session = inject(Session);
  private readonly pageFocus = inject(PageFocus);
  protected readonly info = inject(AppInfo);
  protected readonly unread = inject(Unread);

  protected readonly homePath = homePath;
  protected readonly navigation = mainNavigation;
  /** Without a profile, there are no member pages to go to, only the own account and the pages for moderators. */
  protected readonly hasProfile = computed(() => this.session.user()?.profileComplete ?? false);

  /** On phones, a page with `data: { fill: true }` gets the whole screen and brings a bar of its own. */
  protected readonly fill = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      startWith(null),
      map(() => this.deepest().data['fill'] === true),
    ),
    { requireSync: true },
  );

  constructor() {
    if (this.hasProfile()) this.unread.refresh();
    if (this.session.canModerate()) inject(OpenWork).refresh();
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
