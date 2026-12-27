import { afterNextRender, DOCUMENT, inject, Injectable, Injector } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map, pairwise } from 'rxjs';

/**
 * After a change of page, moves the focus to its heading, so that the keyboard and a screen reader start there. A change of
 * only the query (a filter, a tab, a page of a list) leaves the focus where it is.
 */
@Injectable({ providedIn: 'root' })
export class PageFocus {
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);

  start(): void {
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        map((event) => event.urlAfterRedirects.split(/[?#]/)[0]),
        pairwise(),
        filter(([before, after]) => before !== after),
      )
      .subscribe(() => afterNextRender(() => this.focusPage(), { injector: this.injector }));
  }

  focusPage(): void {
    const main = this.document.querySelector<HTMLElement>('main');
    // The last visible one: an open conversation comes after the list, which is hidden on phones.
    const headings = [...(main?.querySelectorAll<HTMLElement>('h1') ?? [])];
    const target = headings.reverse().find((heading) => heading.checkVisibility()) ?? main;
    if (!target) return;
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }
}
