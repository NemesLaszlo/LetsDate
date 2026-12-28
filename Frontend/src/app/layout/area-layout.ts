import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Session } from '../core/session';
import { Area, openPages } from './areas';

/** The frame of an area: its name, and a navigation with the pages that the signed-in user may open. */
@Component({
  selector: 'app-area-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <p class="small muted">{{ area.title }}</p>
    @if (pages().length > 1) {
      <nav [attr.aria-label]="area.title">
        @for (page of pages(); track page.path) {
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
      padding: 0 0.25rem;
      border-radius: 8px;
      font-size: 0.9375rem;
      font-weight: 500;
      text-decoration: none;
      text-align: center;
      line-height: 1.25rem;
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
      a {
        padding: 0 1rem;
      }
    }
  `,
})
export class AreaLayout {
  private readonly session = inject(Session);
  protected readonly area = inject(ActivatedRoute).snapshot.data['area'] as Area;
  protected readonly pages = computed(() => openPages(this.area, this.session.user()));
}
