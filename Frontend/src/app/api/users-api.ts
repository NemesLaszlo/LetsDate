import { Observable } from 'rxjs';
import { Page } from './page';

export interface UserQuery {
  search: string;
  page: number;
}

/** An account as the people see it who look after the accounts. */
export interface UserAccount {
  id: string;
  userName: string;
  displayName: string;
  photoUrl: string | null;
  /** As they were given: without those that another one includes, and without `Public`. */
  permissions: string[];
}

export interface PermissionInfo {
  name: string;
  /** All permissions that it includes, also through other ones. */
  includes: string[];
}

/** The accounts, for people with `UserReader`. */
export abstract class UsersApi {
  abstract search(query: UserQuery): Observable<Page<UserAccount>>;
  /** Every permission of the application, in the order in which they are shown. */
  abstract permissions(): Observable<PermissionInfo[]>;
  /** Replaces the permissions of an account. Only administrators may do it, and the last one of them stays one. */
  abstract setPermissions(userId: string, permissions: readonly string[]): Observable<void>;
}
