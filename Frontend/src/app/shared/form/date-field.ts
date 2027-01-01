import { Component, computed, input } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import {
  MatDatepicker,
  MatDatepickerInput,
  MatDatepickerToggle,
} from '@angular/material/datepicker';
import { MatError, MatFormField, MatHint, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { provideLocalDays } from '../../core/local-day';
import { CalendarHeader } from './calendar-header';
import { errorText } from './error-text';

/** One day, typed or picked. The rules `minDate` and `maxDate` of the form also limit the calendar. */
@Component({
  selector: 'app-date-field',
  imports: [
    FormField,
    MatDatepicker,
    MatDatepickerInput,
    MatDatepickerToggle,
    MatError,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel,
    MatSuffix,
  ],
  providers: [provideLocalDays()],
  template: `
    <mat-form-field appearance="outline" subscriptSizing="dynamic" hideRequiredMarker>
      <mat-label>{{ label() }}</mat-label>
      <input
        matInput
        [matDatepicker]="picker"
        [formField]="field()"
        [attr.autocomplete]="autocomplete()"
      />
      <mat-datepicker-toggle matSuffix [for]="picker" />
      <mat-datepicker
        #picker
        [calendarHeaderComponent]="header"
        [startAt]="startAt()"
        [startView]="startView()"
      />
      @if (hint()) {
        <mat-hint>{{ hint() }}</mat-hint>
      }
      <mat-error>{{ error() }}</mat-error>
    </mat-form-field>
  `,
})
export class DateField {
  readonly field = input.required<FieldTree<Date | null>>();
  readonly label = input.required<string>();
  readonly hint = input<string>();
  readonly autocomplete = input<string>();
  readonly startAt = input<Date | null>(null);
  readonly startView = input<'month' | 'year' | 'multi-year'>('month');
  protected readonly header = CalendarHeader;
  protected readonly error = computed(() =>
    errorText([this.field()()], 'Enter a date like 4/23/1990.'),
  );
}
