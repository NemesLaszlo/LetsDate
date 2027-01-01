import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { MemberPresence, PresenceApi } from '../presence-api';
import { isVisible, people } from './people';
import { answer } from './scenario';

@Injectable()
export class DemoPresenceApi extends PresenceApi {
  /** Nobody comes or goes in the demo. */
  watch(memberIds: readonly string[]): Observable<readonly MemberPresence[]> {
    return answer(() =>
      people
        .filter((one) => isVisible(one) && memberIds.includes(one.id))
        .map(({ id: memberId, online, lastActiveAt }) => ({ memberId, online, lastActiveAt })),
    );
  }
}
