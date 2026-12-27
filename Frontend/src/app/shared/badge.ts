import { Component, input } from '@angular/core';

/**
 * A small number that asks for attention. It is drawn by the style sheet and not a part of any text or name: what stands next
 * to it has to say what it counts.
 */
@Component({
  selector: 'app-badge',
  template: '',
  styles: `
    :host {
      display: inline-grid;
      place-items: center;
      min-width: 18px;
      height: 18px;
      padding: 0 4px;
      border-radius: 9px;
      background: var(--app-action);
      color: var(--app-on-action);
      font-size: 0.6875rem;
      line-height: 1;
      font-weight: 600;
    }
    :host::before {
      content: attr(data-count);
    }
    // At the corner of an icon or a picture, whose place is relative
    :host(.corner) {
      position: absolute;
      top: -6px;
      left: calc(100% - 11px);
      box-shadow: 0 0 0 2px var(--mat-sys-surface);
    }
  `,
  host: { 'aria-hidden': 'true', '[attr.data-count]': 'count() > 99 ? "99+" : count()' },
})
export class Badge {
  readonly count = input.required<number>();
}
