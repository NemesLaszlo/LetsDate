import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Member, MemberQuery, MembersApi, MemberSummary } from '../members-api';
import { Page } from '../page';
import { isVisible, me, others, Person, visiblePerson } from './people';
import { answerData, pageOf } from './scenario';

@Injectable()
export class DemoMembersApi extends MembersApi {
  search({ gender, minAge, maxAge, orderBy, page }: MemberQuery): Observable<Page<MemberSummary>> {
    const order = orderBy === 'created' ? 'createdAt' : 'lastActiveAt';
    return answerData(() => {
      const found = others
        .filter(isVisible)
        .filter((one) =>
          gender ? gender === 'all' || one.gender === gender : one.gender !== me.gender,
        )
        .filter((one) => one.age >= minAge && one.age <= maxAge)
        .sort((a, b) => b[order].getTime() - a[order].getTime());
      return pageOf(found, page, 12);
    });
  }

  get(id: string): Observable<Member> {
    return answerData(() => visible(visiblePerson(id)));
  }
}

/** What other members get: no user name, and only the approved photos. */
function visible(person: Person): Member {
  const member: Member & Partial<Pick<Person, 'userName'>> = {
    ...person,
    photos: person.photos.filter(({ state }) => state === 'Approved'),
  };
  delete member.userName;
  return member;
}
