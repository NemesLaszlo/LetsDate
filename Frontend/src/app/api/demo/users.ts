import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Role } from '../account-api';
import { Page } from '../page';
import { UserAccount, UserQuery, UsersApi } from '../users-api';
import { anyPerson, people } from './people';
import { answer, answerData, pageOf } from './scenario';

@Injectable()
export class DemoUsersApi extends UsersApi {
  search({ search, page }: UserQuery): Observable<Page<UserAccount>> {
    return answerData(() => {
      const text = search.trim().toLowerCase();
      const found = people
        .map(({ id, userName, knownAs, photoUrl, roles }) => ({
          id,
          userName,
          displayName: knownAs,
          photoUrl,
          roles,
        }))
        .filter(
          (one) => one.userName.includes(text) || one.displayName.toLowerCase().includes(text),
        );
      return pageOf<UserAccount>(found, page, 10);
    });
  }

  setRoles(userId: string, roles: Role[]): Observable<void> {
    return answer(() => {
      anyPerson(userId).roles = roles;
    });
  }
}
