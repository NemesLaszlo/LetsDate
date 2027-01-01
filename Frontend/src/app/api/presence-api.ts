import { Observable } from 'rxjs';

/** Whether a member is there. */
export interface MemberPresence {
  memberId: string;
  /** Null when the server does not know it at the moment. */
  online: boolean | null;
  lastActiveAt: Date;
}

/** Pages use `Presence` in core/, which collects whom all of them show. */
export abstract class PresenceApi {
  /**
   * Tells who of these members is there, and again at every change, always all of them. Somebody whom the signed-in user
   * cannot see, such as after a block, is missing.
   */
  abstract watch(memberIds: readonly string[]): Observable<readonly MemberPresence[]>;
}
