import { LookingFor, MemberFilter } from '../../api/members-api';
import { numberIn } from '../../core/number-in';
import { anyCountry, countries } from '../../shared/country/countries';
import { factChoices } from '../../shared/profile-view/facts';
import { minimumAge } from '../dating-details';

export const maximumAge = 99;
export const maximumInterests = 5;

/**
 * Without a country and a gender: the server then lists people from the country of the signed-in user, and the other gender.
 */
export const noFilter: MemberFilter = {
  country: undefined,
  gender: undefined,
  minAge: minimumAge,
  maxAge: maximumAge,
  lookingFor: undefined,
  interests: [],
};

/** The filter as text, in the address and in the memory of the browser. */
export type FilterTexts = Partial<Record<keyof MemberFilter, string | null>>;

const countryCodes = [anyCountry, ...countries.map(({ code }) => code)];
const genders: readonly MemberFilter['gender'][] = ['Female', 'Male', 'all'];
const answers = Object.keys(factChoices.lookingFor) as LookingFor[];
const idPattern = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i;

/** Whatever makes no sense becomes the default. */
export function readFilter(texts: FilterTexts): MemberFilter {
  const minAge = numberIn(texts.minAge ?? undefined, minimumAge, maximumAge, noFilter.minAge);
  const interests = (texts.interests ?? '').split(',').filter((id) => idPattern.test(id));
  return {
    country: countryCodes.find((one) => one === texts.country),
    gender: genders.find((one) => one === texts.gender),
    minAge,
    maxAge: numberIn(texts.maxAge ?? undefined, minAge, maximumAge, noFilter.maxAge),
    lookingFor: answers.find((one) => one === texts.lookingFor),
    interests: [...new Set(interests)].slice(0, maximumInterests),
  };
}

/** Defaults are null, so that the address stays short. */
export function writeFilter(filter: MemberFilter): Record<keyof MemberFilter, string | null> {
  const { country, gender, minAge, maxAge, lookingFor, interests } = filter;
  return {
    country: country ?? null,
    gender: gender ?? null,
    minAge: minAge === noFilter.minAge ? null : String(minAge),
    maxAge: maxAge === noFilter.maxAge ? null : String(maxAge),
    lookingFor: lookingFor ?? null,
    interests: interests.join(',') || null,
  };
}

/** The two ages count as one, and so do all interests. */
export function countFilters(filter: MemberFilter): number {
  const { country, gender, minAge, maxAge, lookingFor, interests } = writeFilter(filter);
  return [country, gender, minAge ?? maxAge, lookingFor, interests].filter(Boolean).length;
}

export function sameFilter(one: MemberFilter, other: MemberFilter): boolean {
  return JSON.stringify(writeFilter(one)) === JSON.stringify(writeFilter(other));
}
