import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import {
  likesLikeRequest,
  likesListRequest,
  likesRemoveRequest,
} from '../generated/@angular/common.gen';
import { LikeList, LikesApi } from '../likes-api';
import { MemberSummary } from '../members-api';
import { membersPerPage, Page } from '../page';
import { part, toPage } from './convert';
import { toSummary } from './members';
import { Server } from './server';

@Injectable()
export class ServerLikesApi extends LikesApi {
  private readonly server = inject(Server);

  list(list: LikeList, page: number): Observable<Page<MemberSummary>> {
    return this.server
      .send(likesListRequest({ query: { list, ...part(page, membersPerPage) } }))
      .pipe(map((answer) => toPage(answer, membersPerPage, toSummary)));
  }

  like(memberId: string): Observable<{ mutual: boolean }> {
    return this.server.send(likesLikeRequest({ body: { memberId } }));
  }

  unlike(memberId: string): Observable<void> {
    return this.server.done(likesRemoveRequest({ body: { memberId } }));
  }
}
