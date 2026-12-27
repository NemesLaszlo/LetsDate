import { Component, computed, input, output } from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';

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

/** Previous, page numbers and next. It shows nothing when everything fits on one page. */
@Component({
  selector: 'app-paginator',
  imports: [MatButton, MatIconButton, MatIcon],
  template: `
    @if (count() > 1) {
      <nav [attr.aria-label]="label()">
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
    nav {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.125rem;
    }
    .number {
      min-width: 40px;
      padding: 0;
      color: var(--mat-sys-on-surface-variant);
    }
    .number.current {
      background: var(--mat-sys-secondary-container);
      color: var(--mat-sys-on-secondary-container);
    }
    .gap {
      min-width: 1.5rem;
      text-align: center;
      color: var(--mat-sys-on-surface-variant);
    }
  `,
})
export class Paginator {
  /** The first page is 1. */
  readonly page = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly total = input.required<number>();
  readonly label = input('Pages');
  readonly pageChange = output<number>();

  protected readonly count = computed(() => Math.ceil(this.total() / this.pageSize()));
  protected readonly pages = computed(() => pagesToShow(this.page(), this.count()));

  protected go(page: number): void {
    if (page !== this.page() && page >= 1 && page <= this.count()) this.pageChange.emit(page);
  }
}
