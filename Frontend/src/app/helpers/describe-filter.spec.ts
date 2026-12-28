import { noFilter } from '../dating/member-filter/member-filter';
import { describeFilter } from './describe-filter';

describe('describeFilter', () => {
  const start = { country: 'HU', gender: 'Male' } as const;
  const interests = [
    { id: 'i1', name: 'Chess' },
    { id: 'i2', name: 'Yoga' },
  ];

  it('says whom the list shows without a filter', () => {
    expect(describeFilter(noFilter, start, interests)).toBe('Male · Hungary');
  });

  it('names everything that was chosen, but no interest that is gone', () => {
    const filter = {
      country: 'Any',
      gender: 'all',
      minAge: 25,
      maxAge: 40,
      lookingFor: 'Friendship',
      interests: ['i2', 'gone', 'i1'],
    } as const;
    expect(describeFilter(filter, start, interests)).toBe(
      'Everyone · Any country · Age 25 to 40 · New friends · Chess or Yoga',
    );
  });

  it.each([
    [{ minAge: 30 }, 'Male · Hungary · Age 30 and older'],
    [{ maxAge: 30 }, 'Male · Hungary · Up to age 30'],
  ])('says the age of %o', (ages, text) => {
    expect(describeFilter({ ...noFilter, ...ages }, start, interests)).toBe(text);
  });
});
