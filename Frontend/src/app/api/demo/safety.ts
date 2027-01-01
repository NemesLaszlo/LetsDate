import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { AppError } from '../../core/http/app-error';
import { NewReport, SafetyApi } from '../safety-api';
import { anyPerson, blockedByMe, visiblePerson } from './people';
import { answer, scenario } from './scenario';

@Injectable()
export class DemoSafetyApi extends SafetyApi {
  report(report: NewReport): Observable<void> {
    return answer(() => {
      // Nobody reads the reports of the demo.
      if (report.kind === 'Member') visiblePerson(report.memberId);
    });
  }

  block(memberId: string): Observable<void> {
    return answer(() => {
      if (scenario().failBlocking) throw new AppError('server');
      blockedByMe.add(visiblePerson(memberId).userName);
    });
  }

  unblock(memberId: string): Observable<void> {
    return answer(() => {
      blockedByMe.delete(anyPerson(memberId).userName);
    });
  }
}
