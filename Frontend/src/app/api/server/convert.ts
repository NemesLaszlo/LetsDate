import { noFilter } from '../../dating/member-filter/member-filter';
import type { Gender, LookingFor } from '../generated';
import { MemberFilter } from '../members-api';
import { Page } from '../page';

/** The server counts the items to skip, the pages count from page 1. */
export function part(page: number, pageSize: number): { offset: number; count: number } {
  return { offset: (page - 1) * pageSize, count: pageSize };
}

export function toPage<TDto, T>(
  { items, offset, totalItemCount }: { items: TDto[]; offset: number; totalItemCount: number },
  pageSize: number,
  convert: (dto: TDto) => T,
): Page<T> {
  const page = offset / pageSize + 1;
  return { items: items.map(convert), page, pageSize, total: totalItemCount };
}

/** An age at the end of the range is no limit, so somebody who is older than the form can say is found as well. */
export function toFilterQuery(filter: MemberFilter): {
  country?: string;
  gender?: Gender[];
  minAge?: number;
  maxAge?: number;
  lookingFor?: LookingFor;
  interests?: string[];
} {
  const { country, gender, minAge, maxAge, lookingFor, interests } = filter;
  return {
    country,
    gender: gender === 'all' ? ['Female', 'Male'] : gender && [gender],
    minAge: minAge === noFilter.minAge ? undefined : minAge,
    maxAge: maxAge === noFilter.maxAge ? undefined : maxAge,
    lookingFor,
    interests: interests.length > 0 ? [...interests] : undefined,
  };
}
