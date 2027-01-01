import { byDay } from './message-days';
import { ShownMessage } from './shown-message';

const at = (sentAt: Date): ShownMessage => ({
  key: '1',
  stored: { id: '1', seq: 1 },
  isMine: true,
  text: '',
  sentAt,
  state: 'sent',
});

describe('byDay', () => {
  it('groups the messages and names the days', () => {
    const now = new Date(2026, 2, 1, 9, 0);
    const days = byDay(
      [
        at(new Date(2025, 11, 31, 23, 59)),
        at(new Date(2026, 1, 20, 8, 0)),
        at(new Date(2026, 1, 28, 0, 1)),
        at(new Date(2026, 1, 28, 23, 0)),
        at(new Date(2026, 2, 1, 0, 0)),
      ],
      now,
    );
    expect(days.map(({ label, messages }) => [label, messages.length])).toEqual([
      ['December 31, 2025', 1],
      ['Friday, February 20', 1],
      ['Yesterday', 2],
      ['Today', 1],
    ]);
    expect(byDay([])).toEqual([]);
  });
});
