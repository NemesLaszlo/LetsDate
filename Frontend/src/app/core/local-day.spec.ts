import { toOwnFields } from '../dating/dating-details';
import { isoDay, parseDay } from './local-day';

// One zone on each side of UTC: a day that takes the way through UTC is a day off in one of them.
describe.each([
  ['America/New_York', 300],
  ['Asia/Tokyo', -540],
])('a day in %s', (zone, offset) => {
  beforeEach(() => {
    vi.stubEnv('TZ', zone);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('is read as local, however it is written', () => {
    expect(new Date(2026, 0, 1).getTimezoneOffset()).toBe(offset);
    const day = new Date(1990, 3, 23);
    expect(parseDay('4/23/1990')).toEqual(day);
    expect(parseDay(' 04/23/1990 ')).toEqual(day);
    expect(parseDay('1990-04-23')).toEqual(day);
  });

  it('is sent as it was typed', () => {
    expect(isoDay(parseDay('1/1/1990')!)).toBe('1990-01-01');
    expect(isoDay(parseDay('1990-12-31')!)).toBe('1990-12-31');
    const details = { knownAs: 'Vera', birthDate: parseDay('4/23/1990'), city: '', country: '' };
    expect(toOwnFields({ ...details, gender: 'Female' })).toMatchObject({
      birthDate: '1990-04-23',
    });
  });
});

describe('parseDay', () => {
  it.each([
    '2/30/1990',
    '13/1/1990',
    '23.4.1990',
    '4/23/90',
    '1990-4-23',
    '0/0/1990',
    'tomorrow',
    '',
  ])('refuses %j', (text) => expect(parseDay(text)).toBeNull());
});
