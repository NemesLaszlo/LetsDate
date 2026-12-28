import { Provider } from '@angular/core';
import { DemoProfileCatalogApiService } from '@services/api/demo/demo-profile-catalog-api.service';
import { ProfileCatalogApiService } from '@services/api/profile-catalog-api.service';
import { ServerProfileCatalogApiService } from '@services/api/server/server-profile-catalog-api.service';
import { DemoDiscoverApi } from './demo/discover';
import { DemoLikesApi } from './demo/likes';
import { DemoMembersApi } from './demo/members';
import { DemoMessagesApi } from './demo/messages';
import { DemoModerationApi } from './demo/moderation';
import { DemoPhotosApi } from './demo/photos';
import { DemoPresenceApi } from './demo/presence';
import { DemoProfileApi } from './demo/profile';
import { DemoSafetyApi } from './demo/safety';
import { DemoUsersApi } from './demo/users';
import { DiscoverApi } from './discover-api';
import { LikesApi } from './likes-api';
import { MembersApi } from './members-api';
import { MessagesApi } from './messages-api';
import { ModerationApi } from './moderation-api';
import { PhotosApi } from './photos-api';
import { PresenceApi } from './presence-api';
import { ProfileApi } from './profile-api';
import { SafetyApi } from './safety-api';
import { ServerDiscoverApi } from './server/discover';
import { ServerLikesApi } from './server/likes';
import { ServerMembersApi } from './server/members';
import { ServerMessagesApi } from './server/messages';
import { ServerModerationApi } from './server/moderation';
import { ServerPhotosApi } from './server/photos';
import { ServerPresenceApi } from './server/presence';
import { ServerProfileApi } from './server/profile';
import { ServerSafetyApi } from './server/safety';
import { UsersApi } from './users-api';

function demo(): Provider[] {
  return [
    { provide: MembersApi, useClass: DemoMembersApi },
    { provide: DiscoverApi, useClass: DemoDiscoverApi },
    { provide: LikesApi, useClass: DemoLikesApi },
    { provide: SafetyApi, useClass: DemoSafetyApi },
    { provide: PhotosApi, useClass: DemoPhotosApi },
    { provide: PresenceApi, useClass: DemoPresenceApi },
    { provide: ProfileApi, useClass: DemoProfileApi },
    { provide: ProfileCatalogApiService, useClass: DemoProfileCatalogApiService },
    { provide: MessagesApi, useClass: DemoMessagesApi },
    { provide: ModerationApi, useClass: DemoModerationApi },
  ];
}

function server(): Provider[] {
  return [
    { provide: MembersApi, useClass: ServerMembersApi },
    { provide: DiscoverApi, useClass: ServerDiscoverApi },
    { provide: LikesApi, useClass: ServerLikesApi },
    { provide: SafetyApi, useClass: ServerSafetyApi },
    { provide: PhotosApi, useClass: ServerPhotosApi },
    { provide: PresenceApi, useClass: ServerPresenceApi },
    { provide: ProfileApi, useClass: ServerProfileApi },
    { provide: ProfileCatalogApiService, useClass: ServerProfileCatalogApiService },
    { provide: MessagesApi, useClass: ServerMessagesApi },
    { provide: ModerationApi, useClass: ServerModerationApi },
  ];
}

/**
 * Where the data comes from: from the memory of the page, or from the server. `DEMO_DATA` is a constant of the build, so the
 * application holds only one of the two. They are functions, because a list at the top of the file would stay in the build.
 */
export function provideData(): Provider[] {
  return [
    // Demo data in both cases, because the server has no accounts yet.
    { provide: UsersApi, useClass: DemoUsersApi },
    ...(DEMO_DATA ? demo() : server()),
  ];
}
