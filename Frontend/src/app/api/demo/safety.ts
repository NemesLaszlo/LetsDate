import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { SafetyApi } from '../safety-api';
import { anyPerson, blockedByMe } from './people';
import { answer } from './scenario';

@Injectable()
export class DemoSafetyApi extends SafetyApi {
  unblock(memberId: string): Observable<void> {
    return answer(() => {
      blockedByMe.delete(anyPerson(memberId).userName);
    });
  }
}
