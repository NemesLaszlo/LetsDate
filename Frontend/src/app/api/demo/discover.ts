import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { DiscoverApi } from '../discover-api';
import { Member, MemberFilter } from '../members-api';
import { matching, visible } from './members';
import { visiblePerson } from './people';
import { answer, answerData, choosing, scenario } from './scenario';

const passed = new Set<string>();

@Injectable()
export class DemoDiscoverApi extends DiscoverApi {
  next(filter: MemberFilter, count: number): Observable<Member[]> {
    return answerData(() => {
      if (scenario().empty) return [];
      return matching(filter)
        .filter(({ id, likedByMe, mainPhotoId }) => mainPhotoId && !likedByMe && !passed.has(id))
        .sort((a, b) => b.lastActiveAt.getTime() - a.lastActiveAt.getTime())
        .slice(0, count)
        .map(visible);
    });
  }

  pass(memberId: string): Observable<void> {
    return choosing(() => {
      passed.add(visiblePerson(memberId).id);
    });
  }

  undoPass(memberId: string): Observable<void> {
    return answer(() => {
      passed.delete(memberId);
    });
  }
}
