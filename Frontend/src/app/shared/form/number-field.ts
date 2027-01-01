import { Component, computed, input } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { errorText } from './error-text';

@Component({
  selector: 'app-number-field',
  imports: [FormField, MatError, MatFormField, MatInput, MatLabel],
  template: `
    <mat-form-field appearance="outline" subscriptSizing="dynamic" hideRequiredMarker>
      <mat-label>{{ label() }}</mat-label>
      <input matInput type="number" inputmode="numeric" [formField]="field()" />
      <mat-error>{{ error() }}</mat-error>
    </mat-form-field>
  `,
  styles: `
    // The small arrows of the browser look different everywhere; the arrow keys still work.
    input {
      appearance: textfield;
    }
    input::-webkit-inner-spin-button,
    input::-webkit-outer-spin-button {
      appearance: none;
      margin: 0;
    }
  `,
})
export class NumberField {
  readonly field = input.required<FieldTree<number | null>>();
  readonly label = input.required<string>();
  protected readonly error = computed(() => errorText([this.field()()], 'Enter a number.'));
}
