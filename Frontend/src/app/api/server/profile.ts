import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import type { Country, OwnMemberDto } from '../generated';
import {
  membersGetOwnRequest,
  membersUpdateOwnRequest,
  photosDeleteRequest,
  photosSetOrderRequest,
} from '../generated/@angular/common.gen';
import { OwnMember, ProfileApi, ProfileDetails } from '../profile-api';
import { toSummary } from './members';
import { Server } from './server';

function toOwnMember(dto: OwnMemberDto): OwnMember {
  return { ...toSummary(dto), createdAt: new Date(dto.createdAt) };
}

@Injectable()
export class ServerProfileApi extends ProfileApi {
  private readonly server = inject(Server);

  get(): Observable<OwnMember> {
    return this.server.send(membersGetOwnRequest()).pipe(map(toOwnMember));
  }

  save({ country, ...details }: ProfileDetails): Observable<OwnMember> {
    // The field for the country only gives codes of the same list.
    const body = { ...details, country: country as Country };
    return this.server.send(membersUpdateOwnRequest({ body })).pipe(map(toOwnMember));
  }

  orderPhotos(ids: readonly string[]): Observable<void> {
    return this.server.done(photosSetOrderRequest({ body: { photoIds: [...ids] } }));
  }

  deletePhoto(id: string): Observable<void> {
    return this.server.done(photosDeleteRequest({ path: { id } }));
  }
}
