import { Injectable, Provider } from '@angular/core';
import {
  DateAdapter,
  MAT_DATE_FORMATS,
  MAT_NATIVE_DATE_FORMATS,
  NativeDateAdapter,
} from '@angular/material/core';

// A day such as a date of birth has no time and no time zone. In the browser it is a Date at midnight local time, on the way
// to the server the text "1990-04-23". `Date.parse` and `toISOString` use UTC and move the day by one in half of the world.

/** Reads "4/23/1990" and "1990-04-23". Null for everything else, also for days that do not exist. */
export function parseDay(text: string): Date | null {
  const american = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text.trim());
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim());
  const [year, month, day] = american
    ? [american[3], american[1], american[2]].map(Number)
    : (iso?.slice(1).map(Number) ?? []);
  if (!year || !month || !day) return null;
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 ? date : null;
}

/** The day for the server: "1990-04-23". */
export function isoDay(date: Date): string {
  const two = (value: number) => String(value).padStart(2, '0');
  const year = String(date.getFullYear()).padStart(4, '0');
  return `${year}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

@Injectable()
export class LocalDayAdapter extends NativeDateAdapter {
  override parse(value: unknown): Date | null {
    if (typeof value !== 'string' || !value.trim()) return null;
    return parseDay(value) ?? this.invalid();
  }
}

/** For every part with a calendar. */
export function provideLocalDays(): Provider[] {
  return [
    { provide: DateAdapter, useClass: LocalDayAdapter },
    { provide: MAT_DATE_FORMATS, useValue: MAT_NATIVE_DATE_FORMATS },
  ];
}
