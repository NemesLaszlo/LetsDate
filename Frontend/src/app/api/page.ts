/** One page of a list. */
export interface Page<T> {
  items: T[];
  /** The first page is 1. */
  page: number;
  pageSize: number;
  total: number;
}
