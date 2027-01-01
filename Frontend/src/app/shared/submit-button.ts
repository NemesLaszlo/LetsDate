import { booleanAttribute, Component, input } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatProgressSpinner } from '@angular/material/progress-spinner';

/**
 * The main button of a form. While `busy`, it shows progress and cannot be pressed again, but it keeps the focus. Material hides
 * the text of a button that shows progress, also from a screen reader, so it needs another name for that time.
 */
@Component({
  selector: 'app-submit-button',
  imports: [MatButton, MatProgressSpinner],
  template: `
    <button
      matButton="filled"
      type="submit"
      [class.danger]="danger()"
      [disabled]="busy() || disabled()"
      [disabledInteractive]="busy()"
      [showProgress]="busy()"
      [attr.aria-busy]="busy() || null"
      [attr.aria-label]="busy() ? 'Please wait' : null"
    >
      <ng-content />
      @if (busy()) {
        <mat-progress-spinner
          progressIndicator
          mode="indeterminate"
          diameter="20"
          aria-hidden="true"
        />
      }
    </button>
  `,
  styles: `
    :host {
      display: inline-grid;
    }
  `,
})
export class SubmitButton {
  readonly busy = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  /** For something that cannot be undone. */
  readonly danger = input(false, { transform: booleanAttribute });
}
