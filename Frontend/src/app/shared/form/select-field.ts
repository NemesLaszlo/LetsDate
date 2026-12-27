import { Component, computed, input } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatOption, MatSelect } from '@angular/material/select';
import { errorText } from './error-text';

export interface Choice<T> {
  value: T;
  label: string;
}

@Component({
  selector: 'app-select-field',
  imports: [FormField, MatError, MatFormField, MatLabel, MatOption, MatSelect],
  template: `
    <mat-form-field appearance="outline" subscriptSizing="dynamic" hideRequiredMarker>
      <mat-label>{{ label() }}</mat-label>
      <mat-select [formField]="control()">
        @for (choice of choices(); track choice.value) {
          <mat-option [value]="choice.value">{{ choice.label }}</mat-option>
        }
      </mat-select>
      <mat-error>{{ error() }}</mat-error>
    </mat-form-field>
  `,
})
export class SelectField<T extends string> {
  readonly field = input.required<FieldTree<T>>();
  readonly choices = input.required<readonly Choice<T>[]>();
  readonly label = input.required<string>();
  /** The directive cannot work with a type parameter; every choice is a string. */
  protected readonly control = computed(() => this.field() as unknown as FieldTree<string>);
  protected readonly error = computed(() => errorText([this.control()()], 'Choose one.'));
}
