import { Interest } from '@services/api/profile-catalog-api.service';
import { FilterStart } from '@services/members/member-filter-options.service';
import { MemberFilter } from '../api/members-api';
import { noFilter } from '../dating/member-filter/member-filter';
import { countryOrAnyName } from '../shared/country/countries';
import { factChoices } from '../shared/profile-view/facts';

/** "Male · Hungary · Age 25 to 40 · New friends · Chess or Yoga", because the list never starts with everybody. */
export function describeFilter(
  filter: MemberFilter,
  start: FilterStart,
  interests: readonly Interest[],
): string {
  const gender = filter.gender ?? start.gender;
  const chosen = interests.filter(({ id }) => filter.interests.includes(id));
  return [
    gender === 'all' ? 'Everyone' : gender,
    countryOrAnyName(filter.country ?? start.country),
    describeAge(filter),
    filter.lookingFor && factChoices.lookingFor[filter.lookingFor],
    chosen.map(({ name }) => name).join(' or '),
  ]
    .filter(Boolean)
    .join(' · ');
}

function describeAge({ minAge, maxAge }: MemberFilter): string {
  const hasMinimum = minAge !== noFilter.minAge;
  const hasMaximum = maxAge !== noFilter.maxAge;
  if (hasMinimum && hasMaximum) return `Age ${minAge} to ${maxAge}`;
  if (hasMinimum) return `Age ${minAge} and older`;
  return hasMaximum ? `Up to age ${maxAge}` : '';
}
