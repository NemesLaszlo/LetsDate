/** How many members a page of a list has. */
export const membersPerPage = 12;

/** One page of a list. */
export interface Page<T> {
  items: T[];
  /** The first page is 1. */
  page: number;
  pageSize: number;
  total: number;
}
