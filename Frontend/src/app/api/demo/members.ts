import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Member, MemberQuery, MembersApi, MemberSummary } from '../members-api';
import { Page } from '../page';
import { isVisible, me, others, visiblePerson } from './people';
import { answerData, pageOf } from './scenario';

@Injectable()
export class DemoMembersApi extends MembersApi {
  search({ gender, minAge, maxAge, orderBy, page }: MemberQuery): Observable<Page<MemberSummary>> {
    return answerData(() => {
      const found = others
        .filter(isVisible)
        .filter((one) =>
          gender ? gender === 'all' || one.gender === gender : one.gender !== me.gender,
        )
        .filter((one) => one.age >= minAge && one.age <= maxAge)
        .sort((a, b) => b[orderBy].getTime() - a[orderBy].getTime());
      return pageOf(found, page, 12);
    });
  }

  get(id: string): Observable<Member> {
    return answerData(() => visiblePerson(id));
  }
}
