import { relativeTime } from './relative-time';

describe('relativeTime', () => {
  const now = new Date(2026, 5, 15, 12, 0);
  it.each([
    [new Date(2026, 5, 15, 11, 59, 30), 'just now'],
    [new Date(2026, 5, 15, 12, 5), 'just now'],
    [new Date(2026, 5, 15, 11, 55), '5 minutes ago'],
    [new Date(2026, 5, 15, 9, 0), '3 hours ago'],
    [new Date(2026, 5, 14, 11, 0), 'yesterday'],
    [new Date(2026, 5, 11, 12, 0), '4 days ago'],
    [new Date(2026, 3, 2), 'Apr 2'],
    [new Date(2024, 3, 2), 'Apr 2, 2024'],
  ])('says for %s "%s"', (date, text) => expect(relativeTime(date, now)).toBe(text));
});
