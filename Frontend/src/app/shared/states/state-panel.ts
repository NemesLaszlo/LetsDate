import { Component, input } from '@angular/core';
import { MatIcon } from '@angular/material/icon';
import { IconName } from '../icons';

/** A page or a part of it that has nothing to show: empty, an error, no connection. Actions go between the tags. */
@Component({
  selector: 'app-state-panel',
  imports: [MatIcon],
  template: `
    @if (icon(); as name) {
      <mat-icon [svgIcon]="name" />
    }
    <h2>{{ heading() }}</h2>
    @if (text()) {
      <p class="muted">{{ text() }}</p>
    }
    <div class="more"><ng-content /></div>
  `,
  styles: `
    :host {
      display: grid;
      justify-items: center;
      gap: 0.5rem;
      padding: 3rem 1rem;
      text-align: center;
    }
    mat-icon {
      width: 32px;
      height: 32px;
      color: var(--mat-sys-on-surface-variant);
    }
    p {
      max-width: 26rem;
    }
    .more {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.75rem;
      margin-top: 0.5rem;
    }
    .more:empty {
      display: none;
    }
  `,
})
export class StatePanel {
  readonly heading = input.required<string>();
  readonly text = input<string>();
  readonly icon = input<IconName>();
}
