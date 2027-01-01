import { Observable } from 'rxjs';
import { Member, MemberFilter } from './members-api';

/** Members one at a time, to like or to pass. Nobody learns that they were passed. */
export abstract class DiscoverApi {
  /**
   * The next profiles, at most `count`. Never the user, somebody without an approved photo, or somebody whom the user likes or
   * has passed in the last 30 days.
   */
  abstract next(filter: MemberFilter, count: number): Observable<Member[]>;
  abstract pass(memberId: string): Observable<void>;
  /** Takes a pass back. It is no error when there is none. */
  abstract undoPass(memberId: string): Observable<void>;
}
