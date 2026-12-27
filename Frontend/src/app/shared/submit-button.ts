import { booleanAttribute, Component, input } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatProgressSpinner } from '@angular/material/progress-spinner';

/** The main button of a form. While `busy`, it shows progress and cannot be pressed again, but it keeps the focus. */
@Component({
  selector: 'app-submit-button',
  imports: [MatButton, MatProgressSpinner],
  template: `
    <button
      matButton="filled"
      type="submit"
      [class.danger]="danger()"
      [attr.form]="form()"
      [disabled]="busy() || disabled()"
      [disabledInteractive]="busy()"
      [showProgress]="busy()"
      [attr.aria-busy]="busy() || null"
    >
      <ng-content />
      @if (busy()) {
        <mat-progress-spinner
          progressIndicator
          mode="indeterminate"
          diameter="20"
          aria-label="Please wait"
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
  /** The id of the form, for a button that is not inside it. */
  readonly form = input<string>();
}
