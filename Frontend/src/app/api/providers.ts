import { Provider } from '@angular/core';
import { AccountApi } from './account-api';
import { AdminApi } from './admin-api';
import {
  DemoAccountApi,
  DemoAdminApi,
  DemoMembersApi,
  DemoMessagesApi,
  DemoProfileApi,
} from './demo/demo-apis';
import { MembersApi } from './members-api';
import { MessagesApi } from './messages-api';
import { ProfileApi } from './profile-api';

/**
 * Where the data comes from. Until the server has the endpoints, all of it is demo data in the memory of the page. To
 * replace one, write a class that extends the same abstract class and calls the generated client, and name it here.
 */
export function provideApis(): Provider[] {
  return [
    { provide: AccountApi, useClass: DemoAccountApi },
    { provide: MembersApi, useClass: DemoMembersApi },
    { provide: ProfileApi, useClass: DemoProfileApi },
    { provide: MessagesApi, useClass: DemoMessagesApi },
    { provide: AdminApi, useClass: DemoAdminApi },
  ];
}
