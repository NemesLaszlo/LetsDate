import { MemberOrder, MemberQuery } from '../../api/members-api';
import { numberIn } from '../../core/number-in';
import { noFilter, readFilter, writeFilter } from '../../dating/member-filter/member-filter';

export const defaultQuery: MemberQuery = {
  ...noFilter,
  orderBy: 'lastActive',
  page: 1,
};

/** What the address says, as text. */
export type QueryTexts = Partial<Record<keyof MemberQuery, string>>;

/** Reads the query from the address. Whatever makes no sense there becomes the default. */
export function readQuery(texts: QueryTexts): MemberQuery {
  return {
    ...readFilter(texts),
    orderBy: (texts.orderBy === 'created' ? 'created' : 'lastActive') satisfies MemberOrder,
    page: numberIn(texts.page, 1, Number.MAX_SAFE_INTEGER, 1),
  };
}

/** The query for the address. Defaults are left out, so that the address stays short. */
export function writeQuery(query: MemberQuery): Record<keyof MemberQuery, string | null> {
  const text = (name: 'orderBy' | 'page') =>
    query[name] === defaultQuery[name] ? null : String(query[name]);
  return { ...writeFilter(query), orderBy: text('orderBy'), page: text('page') };
}
