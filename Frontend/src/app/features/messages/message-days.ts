import { formatDate } from '@angular/common';
import { ShownMessage } from './shown-message';

export interface MessageDay {
  label: string;
  messages: ShownMessage[];
}

/** Groups messages, which come oldest first, by the day they were sent. */
export function byDay(messages: readonly ShownMessage[], now = new Date()): MessageDay[] {
  const days: MessageDay[] = [];
  let current = '';
  for (const message of messages) {
    const key = message.sentAt.toDateString();
    if (key !== current) {
      current = key;
      days.push({ label: labelOf(message.sentAt, now), messages: [] });
    }
    days[days.length - 1].messages.push(message);
  }
  return days;
}

function labelOf(date: Date, now: Date): string {
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (date.toDateString() === now.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  const sameYear = date.getFullYear() === now.getFullYear();
  return formatDate(date, sameYear ? 'EEEE, MMMM d' : 'MMMM d, y', 'en-US');
}
