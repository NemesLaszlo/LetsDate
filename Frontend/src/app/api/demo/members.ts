import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Member, MemberFilter, MemberQuery, MembersApi, MemberSummary } from '../members-api';
import { Page } from '../page';
import { isVisible, me, others, Person, visiblePerson } from './people';
import { answerData, pageOf } from './scenario';

@Injectable()
export class DemoMembersApi extends MembersApi {
  search(query: MemberQuery): Observable<Page<MemberSummary>> {
    const order = query.orderBy === 'created' ? 'createdAt' : 'lastActiveAt';
    return answerData(() => {
      const found = matching(query).sort((a, b) => b[order].getTime() - a[order].getTime());
      return pageOf(found, query.page, 12);
    });
  }

  get(id: string): Observable<Member> {
    return answerData(() => visible(visiblePerson(id)));
  }
}

export function matching({ gender, minAge, maxAge }: MemberFilter): Person[] {
  return others
    .filter(isVisible)
    .filter((one) =>
      gender ? gender === 'all' || one.gender === gender : one.gender !== me.gender,
    )
    .filter((one) => one.age >= minAge && one.age <= maxAge);
}

/** What other members get: no user name, and only the approved photos. */
export function visible(person: Person): Member {
  const member: Member & Partial<Pick<Person, 'userName'>> = {
    ...person,
    photos: person.photos.filter(({ state }) => state === 'Approved'),
  };
  delete member.userName;
  return member;
}
