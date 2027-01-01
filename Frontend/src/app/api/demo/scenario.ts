import { Observable, of, switchMap, throwError, timer } from 'rxjs';
import { AppError, ErrorKind } from '../../core/http/app-error';
import type { Permission } from '../../core/permissions';
import { SignInOptions } from '../account-api';
import { Page } from '../page';

/**
 * What the demo data should behave like. Tests and screenshots set it before the page starts:
 * `sessionStorage.setItem('letsdate.demo', JSON.stringify({ user: 'anna', empty: true }))`.
 */
export interface Scenario {
  /** The user name of who is signed in. */
  user?: string;
  /** No members, conversations, likes or photos. */
  empty?: boolean;
  /** Every request for data fails like this. */
  fail?: ErrorKind;
  /** Requests for data never end. */
  hang?: boolean;
  /** Messages cannot be sent. */
  failSending?: boolean;
  /** Only people who like each other can write. */
  matchToWrite?: boolean;
  /** Nobody can be blocked. */
  failBlocking?: boolean;
  /** Nobody can be liked or passed. */
  failChoosing?: boolean;
  /** The signed-in user has no photo, or only one in this state. */
  ownPhoto?: 'none' | 'Pending' | 'Rejected';
  /** A moderator clears the texts of the signed-in user while the page with the profile is open. */
  textsCleared?: boolean;
  /** The signed-in user has no profile yet. */
  incomplete?: boolean;
  /** Other permissions for the signed-in user than those of the account. An empty list is an ordinary member. */
  permissions?: Permission[];
  options?: Partial<SignInOptions>;
}

const key = 'letsdate.demo';

export function scenario(): Scenario {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? '{}') as Scenario;
  } catch {
    return {};
  }
}

export function changeScenario(change: Partial<Scenario>): void {
  try {
    sessionStorage.setItem(key, JSON.stringify({ ...scenario(), ...change }));
  } catch {
    // Without a storage, a reload starts the demo again.
  }
}

/** Answers after a moment, like a server. */
export function answer<T>(value: () => T): Observable<T> {
  return timer(150).pipe(switchMap(() => of(value())));
}

/** The same for data of the pages, which can also fail or never arrive. */
export function answerData<T>(value: () => T): Observable<T> {
  const { fail, hang } = scenario();
  if (hang) return new Observable<T>();
  if (fail) return timer(150).pipe(switchMap(() => throwError(() => new AppError(fail))));
  return answer(value);
}

/** The same for liking and passing somebody. */
export function choosing<T>(value: () => T): Observable<T> {
  if (!scenario().failChoosing) return answer(value);
  return timer(150).pipe(switchMap(() => throwError(() => new AppError('server'))));
}

/** Cuts one page out of a list. */
export function pageOf<T>(all: T[], page: number, pageSize: number): Page<T> {
  const items = scenario().empty ? [] : all;
  return {
    items: items.slice((page - 1) * pageSize, page * pageSize),
    page,
    pageSize,
    total: items.length,
  };
}
