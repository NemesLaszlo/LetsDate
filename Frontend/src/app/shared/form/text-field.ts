import { CdkTextareaAutosize } from '@angular/cdk/text-field';
import { booleanAttribute, Component, computed, input, signal } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { MatIconButton } from '@angular/material/button';
import { MatError, MatFormField, MatHint, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { errorText } from './error-text';

/** One line or, with `rows`, a text of at least so many lines that grows with it. A password gets a button that shows it. */
@Component({
  selector: 'app-text-field',
  imports: [
    CdkTextareaAutosize,
    FormField,
    MatError,
    MatFormField,
    MatHint,
    MatIcon,
    MatIconButton,
    MatInput,
    MatLabel,
    MatSuffix,
  ],
  template: `
    <mat-form-field appearance="outline" subscriptSizing="dynamic" hideRequiredMarker>
      <mat-label>{{ label() }}</mat-label>
      @if (rows(); as lines) {
        <textarea
          matInput
          cdkTextareaAutosize
          [style.min-height.lh]="lines"
          [formField]="field()"
        ></textarea>
      } @else {
        <input
          matInput
          [type]="shown() ? 'text' : type()"
          [formField]="field()"
          [attr.autocomplete]="autocomplete()"
          [attr.autocapitalize]="plain() ? 'none' : null"
          [attr.spellcheck]="plain() ? 'false' : null"
        />
      }
      @if (type() === 'password') {
        <button
          matSuffix
          matIconButton
          type="button"
          [attr.aria-label]="shown() ? 'Hide password' : 'Show password'"
          (click)="shown.set(!shown())"
        >
          <mat-icon [svgIcon]="shown() ? 'hide' : 'show'" />
        </button>
      }
      @if (hint()) {
        <mat-hint>{{ hint() }}</mat-hint>
      }
      <mat-error>{{ error() }}</mat-error>
    </mat-form-field>
  `,
  styles: `
    // Not with the rows of the CDK: it measures a line only once, which can be before the font has its size.
    textarea {
      max-height: 16lh;
    }
  `,
})
export class TextField {
  readonly field = input.required<FieldTree<string>>();
  readonly label = input.required<string>();
  readonly type = input<'text' | 'email' | 'password' | 'search'>('text');
  readonly rows = input<number>();
  readonly hint = input<string>();
  readonly autocomplete = input<string>();
  /** For user names and codes: no capital letters and no spelling help. */
  readonly plain = input(false, { transform: booleanAttribute });

  protected readonly shown = signal(false);
  protected readonly error = computed(() => errorText([this.field()()], 'Check this value.'));
}
