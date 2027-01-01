import { Component, computed, input } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import {
  MatDatepickerToggle,
  MatDateRangeInput,
  MatDateRangePicker,
  MatEndDate,
  MatStartDate,
} from '@angular/material/datepicker';
import { MatError, MatFormField, MatLabel, MatSuffix } from '@angular/material/form-field';
import { provideLocalDays } from '../../core/local-day';
import { CalendarHeader } from './calendar-header';
import { errorText } from './error-text';

/** Two days, each may be left out. */
@Component({
  selector: 'app-date-range-field',
  imports: [
    FormField,
    MatDatepickerToggle,
    MatDateRangeInput,
    MatDateRangePicker,
    MatEndDate,
    MatError,
    MatFormField,
    MatLabel,
    MatStartDate,
    MatSuffix,
  ],
  providers: [provideLocalDays()],
  template: `
    <mat-form-field appearance="outline" subscriptSizing="dynamic" hideRequiredMarker>
      <mat-label>{{ label() }}</mat-label>
      <mat-date-range-input [rangePicker]="picker">
        <input matStartDate [formField]="from()" [attr.aria-label]="label() + ', from'" />
        <input matEndDate [formField]="to()" [attr.aria-label]="label() + ', to'" />
      </mat-date-range-input>
      <mat-datepicker-toggle matSuffix [for]="picker" />
      <mat-date-range-picker #picker [calendarHeaderComponent]="header" />
      <mat-error>{{ error() }}</mat-error>
    </mat-form-field>
  `,
})
export class DateRangeField {
  readonly from = input.required<FieldTree<Date | null>>();
  readonly to = input.required<FieldTree<Date | null>>();
  readonly label = input.required<string>();
  protected readonly header = CalendarHeader;
  protected readonly error = computed(() =>
    errorText([this.from()(), this.to()()], 'Enter dates like 4/23/2026, the earlier one first.'),
  );
}
