import {
  createEnvironmentInjector,
  EnvironmentInjector,
  inject,
  Injectable,
  Provider,
} from '@angular/core';
import { ProfileCatalogApiService } from '@services/api/profile-catalog-api.service';
import { AccountApi } from './account-api';
import { DemoAccountApi } from './demo/account';
import { DiscoverApi } from './discover-api';
import { LikesApi } from './likes-api';
import { MembersApi } from './members-api';
import { MessagesApi } from './messages-api';
import { ModerationApi } from './moderation-api';
import { PhotosApi } from './photos-api';
import { PresenceApi } from './presence-api';
import { ProfileApi } from './profile-api';
import { SafetyApi } from './safety-api';
import { UsersApi } from './users-api';

/** What only somebody who is signed in needs. `data.ts` says where it comes from. */
const areas = [
  MembersApi,
  DiscoverApi,
  LikesApi,
  SafetyApi,
  PhotosApi,
  PresenceApi,
  ProfileApi,
  ProfileCatalogApiService,
  MessagesApi,
  ModerationApi,
  UsersApi,
];

let data: typeof import('./data') | undefined;

/**
 * Loads the part of the program that gets the data, which is too large for the first download. The pages behind the sign-in
 * wait for it in app.routes.ts.
 */
export async function loadData(): Promise<void> {
  data = await import('./data');
}

/** Holds one object for each area, made when the first page asks for it. */
@Injectable({ providedIn: 'root' })
class Data {
  readonly injector: EnvironmentInjector;

  constructor() {
    if (!data) throw new Error('A page asked for data before loadData() was through.');
    this.injector = createEnvironmentInjector(data.provideData(), inject(EnvironmentInjector));
  }
}

export function provideApis(): Provider[] {
  return [
    // Demo data in every build, because the server has no accounts yet.
    { provide: AccountApi, useClass: DemoAccountApi },
    ...areas.map((area) => ({
      provide: area,
      useFactory: () => inject(Data).injector.get<unknown>(area, undefined, { self: true }),
    })),
  ];
}
