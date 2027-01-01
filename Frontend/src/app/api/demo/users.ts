import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { AppError } from '../../core/http/app-error';
import { Page } from '../page';
import { PermissionInfo, UserAccount, UserQuery, UsersApi } from '../users-api';
import { accounts, give } from './accounts';
import { permissionInfos } from './permissions';
import { answer, answerData, pageOf } from './scenario';

@Injectable()
export class DemoUsersApi extends UsersApi {
  search({ search, page }: UserQuery): Observable<Page<UserAccount>> {
    return answerData(() => {
      const text = search.trim().toLowerCase();
      const found = accounts().filter(
        (one) => one.userName.includes(text) || one.displayName.toLowerCase().includes(text),
      );
      return pageOf<UserAccount>(found, page, 10);
    });
  }

  permissions(): Observable<PermissionInfo[]> {
    return answerData(() => permissionInfos);
  }

  setPermissions(userId: string, permissions: readonly string[]): Observable<void> {
    return answer(() => {
      const account = accounts().find((one) => one.id === userId);
      if (!account) throw new AppError('notFound');
      const administrators = accounts().filter((one) => one.permissions.includes('SuperAdmin'));
      const isLast = administrators.length === 1 && administrators[0].id === userId;
      if (isLast && !permissions.includes('SuperAdmin')) {
        throw new AppError(
          'conflict',
          'This is the last administrator. Make somebody else an administrator first.',
        );
      }
      give(account.userName, permissions);
    });
  }
}
