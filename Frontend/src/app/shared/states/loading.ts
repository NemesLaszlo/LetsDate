import { Component, input } from '@angular/core';
import { MatProgressSpinner } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-loading',
  imports: [MatProgressSpinner],
  template: `
    <mat-progress-spinner mode="indeterminate" diameter="28" aria-hidden="true" />
    <span class="muted small">{{ text() }}</span>
  `,
  styles: `
    :host {
      display: grid;
      justify-items: center;
      gap: 0.75rem;
      padding: 3rem 1rem;
      // A fast answer shows no flash of the spinner.
      animation: appear 0.2s 0.25s both;
    }
    @keyframes appear {
      from {
        opacity: 0;
      }
    }
  `,
  host: { role: 'status' },
})
export class Loading {
  readonly text = input('Loading');
}
