import { formatDate } from '@angular/common';
import { Pipe, PipeTransform } from '@angular/core';

const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;
const format = new Intl.RelativeTimeFormat('en-US', { numeric: 'auto' });

/** "just now", "5 minutes ago", "yesterday", and the date after a week. */
export function relativeTime(date: Date, now = new Date()): string {
  const past = now.getTime() - date.getTime();
  if (past < minute) return 'just now';
  if (past < hour) return format.format(-Math.floor(past / minute), 'minute');
  if (past < day) return format.format(-Math.floor(past / hour), 'hour');
  if (past < 7 * day) return format.format(-Math.floor(past / day), 'day');
  return formatDate(date, date.getFullYear() === now.getFullYear() ? 'MMM d' : 'MMM d, y', 'en-US');
}

@Pipe({ name: 'relativeTime' })
export class RelativeTimePipe implements PipeTransform {
  transform(date: Date): string {
    return relativeTime(date);
  }
}
