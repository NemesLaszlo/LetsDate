import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  blocksBlockRequest,
  blocksRemoveRequest,
  reportsCreateRequest,
} from '../generated/@angular/common.gen';
import { NewReport, SafetyApi } from '../safety-api';
import { Server } from './server';

@Injectable()
export class ServerSafetyApi extends SafetyApi {
  private readonly server = inject(Server);

  report(report: NewReport): Observable<void> {
    return this.server.done(reportsCreateRequest({ body: report }));
  }

  block(memberId: string): Observable<void> {
    return this.server.done(blocksBlockRequest({ body: { memberId } }));
  }

  unblock(memberId: string): Observable<void> {
    return this.server.done(blocksRemoveRequest({ body: { memberId } }));
  }
}
