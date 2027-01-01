import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import type { MemberDto } from '../generated';
import { membersGetRequest, membersListRequest } from '../generated/@angular/common.gen';
import { Member, MemberQuery, MembersApi, MemberSummary } from '../members-api';
import { membersPerPage, Page } from '../page';
import { part, toFilterQuery, toPage } from './convert';
import { Server } from './server';

export function toSummary<T extends { lastActiveAt: string }>(dto: T) {
  return { ...dto, lastActiveAt: new Date(dto.lastActiveAt) };
}

export function toMember(dto: MemberDto): Member {
  return { ...toSummary(dto), createdAt: new Date(dto.createdAt) };
}

@Injectable()
export class ServerMembersApi extends MembersApi {
  private readonly server = inject(Server);

  search({ orderBy, page, ...filter }: MemberQuery): Observable<Page<MemberSummary>> {
    const query = { ...toFilterQuery(filter), orderBy, ...part(page, membersPerPage) };
    return this.server
      .send(membersListRequest({ query }))
      .pipe(map((answer) => toPage(answer, membersPerPage, toSummary)));
  }

  get(id: string): Observable<Member> {
    return this.server.send(membersGetRequest({ path: { id } })).pipe(map(toMember));
  }
}
