import { Component, computed, input } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { MatError, MatFormField, MatHint, MatLabel } from '@angular/material/form-field';
import { MatOption, MatSelect } from '@angular/material/select';
import { errorText } from '../../../shared/form/error-text';
import { Choice } from '../../../shared/form/select-field';

/** A list from which people choose up to `maximum` entries. The form also needs a rule for it: Ctrl+A chooses all of them. */
@Component({
  selector: 'app-multi-select-field',
  imports: [FormField, MatError, MatFormField, MatHint, MatLabel, MatOption, MatSelect],
  templateUrl: './multi-select-field.component.html',
})
export class MultiSelectFieldComponent {
  readonly field = input.required<FieldTree<string[]>>();
  readonly choices = input.required<readonly Choice<string>[]>();
  readonly label = input.required<string>();
  readonly maximum = input.required<number>();
  readonly hint = input<string>();

  protected readonly isFull = computed(() => this.field()().value().length >= this.maximum());
  protected readonly error = computed(() => errorText([this.field()()], 'Choose fewer.'));

  protected isDisabled(value: string): boolean {
    return this.isFull() && !this.field()().value().includes(value);
  }
}
