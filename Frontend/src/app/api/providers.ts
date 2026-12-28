import { Provider } from '@angular/core';
import { AccountApi } from './account-api';
import { DemoAccountApi } from './demo/account';
import { DemoDiscoverApi } from './demo/discover';
import { DemoLikesApi } from './demo/likes';
import { DemoMembersApi } from './demo/members';
import { DemoMessagesApi } from './demo/messages';
import { DemoModerationApi } from './demo/moderation';
import { DemoPhotosApi } from './demo/photos';
import { DemoProfileApi } from './demo/profile';
import { DemoSafetyApi } from './demo/safety';
import { DemoUsersApi } from './demo/users';
import { DiscoverApi } from './discover-api';
import { LikesApi } from './likes-api';
import { MembersApi } from './members-api';
import { MessagesApi } from './messages-api';
import { ModerationApi } from './moderation-api';
import { PhotosApi } from './photos-api';
import { ProfileApi } from './profile-api';
import { SafetyApi } from './safety-api';
import { UsersApi } from './users-api';

/**
 * Where the data comes from. Until the server has the endpoints, all of it is demo data in the memory of the page. To
 * replace one, write a class that extends the same abstract class and calls the generated client, and name it here.
 */
export function provideApis(): Provider[] {
  return [
    { provide: AccountApi, useClass: DemoAccountApi },
    { provide: MembersApi, useClass: DemoMembersApi },
    { provide: DiscoverApi, useClass: DemoDiscoverApi },
    { provide: LikesApi, useClass: DemoLikesApi },
    { provide: SafetyApi, useClass: DemoSafetyApi },
    { provide: PhotosApi, useClass: DemoPhotosApi },
    { provide: ProfileApi, useClass: DemoProfileApi },
    { provide: MessagesApi, useClass: DemoMessagesApi },
    { provide: ModerationApi, useClass: DemoModerationApi },
    { provide: UsersApi, useClass: DemoUsersApi },
  ];
}
