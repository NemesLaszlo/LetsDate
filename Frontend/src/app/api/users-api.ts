import { Observable } from 'rxjs';
import { Role } from './account-api';
import { Page } from './page';

export interface UserQuery {
  search: string;
  page: number;
}

/** An account as administrators see it. */
export interface UserAccount {
  id: string;
  userName: string;
  displayName: string;
  photoUrl: string | null;
  roles: Role[];
}

/** The accounts, for administrators. */
export abstract class UsersApi {
  abstract search(query: UserQuery): Observable<Page<UserAccount>>;
  abstract setRoles(userId: string, roles: Role[]): Observable<void>;
}
