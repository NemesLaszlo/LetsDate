import { Observable } from 'rxjs';

/** Blocking people. Reporting them belongs here too. */
export abstract class SafetyApi {
  abstract unblock(memberId: string): Observable<void>;
}
