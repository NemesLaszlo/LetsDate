import { Component, computed, input } from '@angular/core';
import { MatIcon } from '@angular/material/icon';

/** An error that belongs to the whole form, such as a wrong password. */
@Component({
  selector: 'app-form-error',
  imports: [MatIcon],
  template: `
    @if (text()) {
      <p class="small"><mat-icon svgIcon="error" />{{ text() }}</p>
    }
  `,
  styles: `
    p {
      display: flex;
      gap: 0.5rem;
      padding: 0.75rem;
      border-radius: 8px;
      background: var(--mat-sys-error-container);
      color: var(--mat-sys-on-error-container);
    }
    mat-icon {
      flex: none;
      width: 20px;
      height: 20px;
    }
  `,
  host: { role: 'alert', '[style.display]': 'text() ? null : "none"' },
})
export class FormError {
  readonly form = input.required<() => { errors(): readonly { message?: string }[] }>();
  protected readonly text = computed(() => this.form()().errors()[0]?.message);
}
