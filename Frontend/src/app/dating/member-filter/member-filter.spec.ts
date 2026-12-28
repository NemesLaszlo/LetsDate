import { MemberFilter } from '../../api/members-api';
import {
  countFilters,
  maximumInterests,
  noFilter,
  readFilter,
  sameFilter,
  writeFilter,
} from './member-filter';

const id = (number: number) => `00000000-0000-4000-8000-00000000000${number}`;
const everything: MemberFilter = {
  country: 'Any',
  gender: 'all',
  minAge: 25,
  maxAge: 40,
  lookingFor: 'Friendship',
  interests: [id(1), id(2)],
};

describe('member filter', () => {
  it('is the same after it was written and read', () => {
    expect(readFilter(writeFilter(everything))).toEqual(everything);
    expect(readFilter(writeFilter(noFilter))).toEqual(noFilter);
    expect(readFilter({ country: 'AT' }).country).toBe('AT');
  });

  it('replaces nonsense by the defaults', () => {
    const texts = { country: 'at', gender: 'x', lookingFor: 'Love', interests: 'Chess,,1' };
    expect(readFilter(texts)).toEqual(noFilter);
  });

  it('takes each interest once, and not more than the server does', () => {
    const interests = [1, 1, 2, 3, 4, 5, 6].map(id).join(',');
    expect(readFilter({ interests }).interests).toEqual([1, 2, 3, 4, 5].map(id));
    expect(maximumInterests).toBe(5);
  });

  it('counts the two ages as one, and the interests as well', () => {
    expect(countFilters(noFilter)).toBe(0);
    expect(countFilters({ ...noFilter, gender: 'Male', minAge: 30, maxAge: 40 })).toBe(2);
    expect(countFilters({ ...noFilter, maxAge: 40 })).toBe(1);
    expect(countFilters(everything)).toBe(5);
  });

  it('knows the same filter', () => {
    expect(sameFilter(everything, { ...everything, interests: [id(1), id(2)] })).toBe(true);
    for (const change of [
      { country: 'AT' },
      { gender: undefined },
      { maxAge: 41 },
      { lookingFor: undefined },
      { interests: [id(1)] },
    ]) {
      expect(sameFilter(everything, { ...everything, ...change })).toBe(false);
    }
  });
});
