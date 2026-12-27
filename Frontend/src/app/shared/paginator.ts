import { Component, computed, effect, inject, input } from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { Router } from '@angular/router';

/** The pages to offer: the first, the last and the ones around the current; `null` is a gap. */
export function pagesToShow(current: number, count: number): (number | null)[] {
  if (count <= 5) return Array.from({ length: count }, (_, index) => index + 1);
  const from = Math.min(Math.max(current - 1, 1), count - 2);
  const middle = [from, from + 1, from + 2];
  const pages = [...new Set([1, ...middle, count])].sort((a, b) => a - b);
  return pages.flatMap((page, index) =>
    index > 0 && page - pages[index - 1] > 1 ? [null, page] : [page],
  );
}

/**
 * Previous, page numbers and next. The number is in the address (`?page=2`), and the page with the list reads it there. It
 * shows nothing when everything fits on one page.
 */
@Component({
  selector: 'app-paginator',
  imports: [MatButton, MatIconButton, MatIcon],
  template: `
    @if (count() > 1) {
      <nav aria-label="Pages">
        <button
          matIconButton
          type="button"
          aria-label="Previous page"
          disabledInteractive
          [disabled]="page() <= 1"
          (click)="go(page() - 1)"
        >
          <mat-icon svgIcon="previous" />
        </button>
        @for (number of pages(); track $index) {
          @if (number === null) {
            <span class="gap" aria-hidden="true">…</span>
          } @else {
            <button
              matButton
              type="button"
              class="number"
              [class.current]="number === page()"
              [attr.aria-label]="'Page ' + number"
              [attr.aria-current]="number === page() ? 'page' : null"
              (click)="go(number)"
            >
              {{ number }}
            </button>
          }
        }
        <button
          matIconButton
          type="button"
          aria-label="Next page"
          disabledInteractive
          [disabled]="page() >= count()"
          (click)="go(page() + 1)"
        >
          <mat-icon svgIcon="next" />
        </button>
      </nav>
    }
  `,
  styles: `
    :host:empty {
      display: none;
    }
    nav {
      display: flex;
      align-items: center;
      justify-content: center;
      margin-top: 1.5rem;
    }
    .number {
      min-width: 44px;
      padding: 0;
      color: var(--mat-sys-on-surface-variant);
    }
    .number.current {
      background: var(--mat-sys-secondary-container);
      color: var(--mat-sys-on-secondary-container);
    }
    .gap {
      min-width: 1rem;
      text-align: center;
      color: var(--mat-sys-on-surface-variant);
    }
  `,
})
export class Paginator {
  private readonly router = inject(Router);

  /** The first page is 1. */
  readonly page = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly total = input.required<number>();

  protected readonly count = computed(() => Math.ceil(this.total() / this.pageSize()));
  protected readonly pages = computed(() => pagesToShow(this.page(), this.count()));

  constructor() {
    // An old link, or a list that got shorter. Without a step in the history, so that "back" does not come here again.
    effect(() => {
      if (this.count() > 0 && this.page() > this.count()) this.open(this.count(), true);
    });
  }

  protected go(page: number): void {
    if (page !== this.page() && page >= 1 && page <= this.count()) this.open(page, false);
  }

  private open(page: number, replaceUrl: boolean): void {
    void this.router.navigate([], {
      queryParams: { page: page === 1 ? null : page },
      queryParamsHandling: 'merge',
      replaceUrl,
    });
  }
}
