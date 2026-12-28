import { countFilters, noFilter, readFilter, sameFilter, writeFilter } from './member-filter';

describe('member filter', () => {
  it('is the same after it was written and read', () => {
    const filter = { gender: 'all', minAge: 25, maxAge: 40 } as const;
    expect(readFilter(writeFilter(filter))).toEqual(filter);
    expect(readFilter(writeFilter(noFilter))).toEqual(noFilter);
  });

  it('counts the two ages as one', () => {
    expect(countFilters(noFilter)).toBe(0);
    expect(countFilters({ gender: 'Male', minAge: 30, maxAge: 40 })).toBe(2);
  });

  it('knows the same filter', () => {
    expect(sameFilter(noFilter, { ...noFilter })).toBe(true);
    expect(sameFilter(noFilter, { ...noFilter, gender: 'all' })).toBe(false);
    expect(sameFilter(noFilter, { ...noFilter, maxAge: 40 })).toBe(false);
  });
});
