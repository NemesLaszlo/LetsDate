import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { LikeList, LikesApi } from '../likes-api';
import { MemberSummary } from '../members-api';
import { Page } from '../page';
import { isVisible, others, visiblePerson } from './people';
import { answer, answerData, choosing, pageOf } from './scenario';

@Injectable()
export class DemoLikesApi extends LikesApi {
  list(list: LikeList, page: number): Observable<Page<MemberSummary>> {
    return answerData(() => {
      const found = others
        .filter(isVisible)
        .filter((one) => list === 'liked-by' || one.likedByMe)
        .filter((one) => list === 'liked' || one.likesMe);
      return pageOf(found, page, 12);
    });
  }

  like(memberId: string): Observable<{ mutual: boolean }> {
    return choosing(() => {
      const person = visiblePerson(memberId);
      person.likedByMe = true;
      return { mutual: person.likesMe };
    });
  }

  unlike(memberId: string): Observable<void> {
    return answer(() => {
      visiblePerson(memberId).likedByMe = false;
    });
  }
}
