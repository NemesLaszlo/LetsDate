import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { DiscoverApi } from '../discover-api';
import {
  discoverListRequest,
  discoverPassRequest,
  discoverUndoPassRequest,
} from '../generated/@angular/common.gen';
import { Member, MemberFilter } from '../members-api';
import { toFilterQuery } from './convert';
import { toMember } from './members';
import { Server } from './server';

@Injectable()
export class ServerDiscoverApi extends DiscoverApi {
  private readonly server = inject(Server);

  next(filter: MemberFilter, count: number): Observable<Member[]> {
    return this.server
      .send(discoverListRequest({ query: { ...toFilterQuery(filter), count } }))
      .pipe(map((members) => members.map(toMember)));
  }

  pass(memberId: string): Observable<void> {
    return this.server.done(discoverPassRequest({ body: { memberId } }));
  }

  undoPass(memberId: string): Observable<void> {
    return this.server.done(discoverUndoPassRequest({ body: { memberId } }));
  }
}
