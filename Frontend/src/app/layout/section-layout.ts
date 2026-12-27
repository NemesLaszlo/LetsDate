import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

/**
 * The frame of a group of pages with a navigation of its own, such as the administration. The navigation comes from the
 * routes: every child with a title and an address without parameters is in it, in the same order. A new page is therefore
 * only one more route. The name of the group is `data: { section: 'Administration' }`.
 */
@Component({
  selector: 'app-section-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <p class="small muted">{{ name }}</p>
    @if (pages.length > 1) {
      <nav [attr.aria-label]="name">
        @for (page of pages; track page.path) {
          <a [routerLink]="page.path" routerLinkActive="active" ariaCurrentWhenActive="page">
            {{ page.title }}
          </a>
        }
      </nav>
    }
    <router-outlet />
  `,
  styles: `
    // On a phone, the entries fill rows of equal columns, so that all of them are visible without scrolling sideways.
    nav {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(6rem, 1fr));
      gap: 0.25rem;
      margin: 0.5rem 0 1.25rem;
      padding: 0.25rem;
      border-radius: 12px;
      background: var(--mat-sys-surface-variant);
    }
    a {
      display: grid;
      place-items: center;
      min-height: 44px;
      padding: 0 1rem;
      border-radius: 8px;
      font-size: 0.9375rem;
      font-weight: 500;
      text-decoration: none;
      white-space: nowrap;
      color: var(--mat-sys-on-surface-variant);
    }
    a:hover {
      color: var(--mat-sys-on-surface);
    }
    a.active {
      background: var(--mat-sys-surface);
      color: var(--mat-sys-on-surface);
    }
    @media (min-width: 720px) {
      nav {
        display: inline-flex;
      }
    }
  `,
})
export class SectionLayout {
  private readonly route = inject(ActivatedRoute).snapshot;
  protected readonly name = this.route.data['section'] as string;
  protected readonly pages = (this.route.routeConfig?.children ?? []).filter(
    ({ path, title }) => title && path && !path.includes(':'),
  );
}
