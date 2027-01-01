import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { anyCountry } from '../../shared/country/countries';
import { Member, MemberFilter, MemberQuery, MembersApi, MemberSummary } from '../members-api';
import { membersPerPage, Page } from '../page';
import { isVisible, me, others, Person, visiblePerson } from './people';
import { answerData, pageOf } from './scenario';

@Injectable()
export class DemoMembersApi extends MembersApi {
  search(query: MemberQuery): Observable<Page<MemberSummary>> {
    const order = query.orderBy === 'Created' ? 'createdAt' : 'lastActiveAt';
    return answerData(() => {
      const found = matching(query).sort((a, b) => b[order].getTime() - a[order].getTime());
      return pageOf(found.map(summary), query.page, membersPerPage);
    });
  }

  get(id: string): Observable<Member> {
    return answerData(() => visible(visiblePerson(id)));
  }
}

export function matching(filter: MemberFilter): Person[] {
  const { country = me.country, gender, minAge, maxAge, lookingFor, interests } = filter;
  return others
    .filter(isVisible)
    .filter((one) => country === anyCountry || one.country === country)
    .filter((one) =>
      gender ? gender === 'all' || one.gender === gender : one.gender !== me.gender,
    )
    .filter((one) => one.age >= minAge && one.age <= maxAge)
    .filter((one) => !lookingFor || one.facts.lookingFor === lookingFor)
    .filter((one) => !interests.length || one.interests.some(({ id }) => interests.includes(id)));
}

/** What other members get in a list. No user name: people sign in with it. */
export function summary(person: Person): MemberSummary {
  const { id, knownAs, age, city, country, mainPhotoId, lastActiveAt, likedByMe } = person;
  return { id, knownAs, age, city, country, mainPhotoId, lastActiveAt, likedByMe };
}

/** What other members get of a whole profile: only the approved photos. */
export function visible(person: Person): Member {
  const { gender, aboutMe, facts, answers, interests, photos, createdAt, likesMe } = person;
  return {
    ...summary(person),
    gender,
    aboutMe,
    facts,
    answers: answers.map(({ question, answer }) => ({ question, answer })),
    interests: interests.map(({ name }) => name),
    photos: photos.filter(({ state }) => state === 'Approved').map(({ id }) => ({ id })),
    createdAt,
    likesMe,
  };
}
