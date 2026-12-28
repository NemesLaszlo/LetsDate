import { MemberFilter } from '../../api/members-api';
import { numberIn } from '../../core/number-in';
import { minimumAge } from '../dating-details';

export const maximumAge = 99;

/** Without a gender: the server then lists the other one than that of the signed-in user. */
export const noFilter: MemberFilter = {
  gender: undefined,
  minAge: minimumAge,
  maxAge: maximumAge,
};

/** The filter as text, in the address and in the memory of the browser. */
export type FilterTexts = Partial<Record<keyof MemberFilter, string | null>>;

const genders: readonly MemberFilter['gender'][] = ['Female', 'Male', 'all'];

/** Whatever makes no sense becomes the default. */
export function readFilter(texts: FilterTexts): MemberFilter {
  const minAge = numberIn(texts.minAge ?? undefined, minimumAge, maximumAge, noFilter.minAge);
  return {
    gender: genders.find((one) => one === texts.gender),
    minAge,
    maxAge: numberIn(texts.maxAge ?? undefined, minAge, maximumAge, noFilter.maxAge),
  };
}

/** Defaults are null, so that the address stays short. */
export function writeFilter(filter: MemberFilter): Record<keyof MemberFilter, string | null> {
  const text = (name: keyof MemberFilter) =>
    filter[name] === noFilter[name] ? null : String(filter[name]);
  return { gender: text('gender'), minAge: text('minAge'), maxAge: text('maxAge') };
}

/** The two ages count as one. */
export function countFilters(filter: MemberFilter): number {
  const age = filter.minAge !== noFilter.minAge || filter.maxAge !== noFilter.maxAge;
  return Number(filter.gender !== undefined) + Number(age);
}

export function sameFilter(one: MemberFilter, other: MemberFilter): boolean {
  return one.gender === other.gender && one.minAge === other.minAge && one.maxAge === other.maxAge;
}
