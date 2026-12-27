import { numberIn } from '../../core/number-in';
import { MemberOrder, MemberQuery } from '../../api/models';
import { minimumAge } from '../account/account-rules';

export const maximumAge = 99;
export const defaultQuery: MemberQuery = {
  gender: 'all',
  minAge: minimumAge,
  maxAge: maximumAge,
  orderBy: 'lastActive',
  page: 1,
};

/** What the address says, as text. */
export type QueryTexts = Partial<Record<keyof MemberQuery, string>>;

/** Reads the query from the address. Whatever makes no sense there becomes the default. */
export function readQuery(texts: QueryTexts): MemberQuery {
  const minAge = numberIn(texts.minAge, minimumAge, maximumAge, defaultQuery.minAge);
  return {
    gender: texts.gender === 'female' || texts.gender === 'male' ? texts.gender : 'all',
    minAge,
    maxAge: numberIn(texts.maxAge, minAge, maximumAge, defaultQuery.maxAge),
    orderBy: (texts.orderBy === 'created' ? 'created' : 'lastActive') satisfies MemberOrder,
    page: numberIn(texts.page, 1, Number.MAX_SAFE_INTEGER, 1),
  };
}

/** The query for the address. Defaults are left out, so that the address stays short. */
export function writeQuery(query: MemberQuery): Record<keyof MemberQuery, string | null> {
  const text = (name: keyof MemberQuery) =>
    query[name] === defaultQuery[name] ? null : String(query[name]);
  return {
    gender: text('gender'),
    minAge: text('minAge'),
    maxAge: text('maxAge'),
    orderBy: text('orderBy'),
    page: text('page'),
  };
}

export function countFilters(query: MemberQuery): number {
  const age = query.minAge !== defaultQuery.minAge || query.maxAge !== defaultQuery.maxAge;
  return Number(query.gender !== 'all') + Number(age);
}
