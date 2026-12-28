import { Observable } from 'rxjs';

export type ReportReason =
  'Spam' | 'Harassment' | 'FakeProfile' | 'Inappropriate' | 'Underage' | 'Other';

/** What a report is about. */
export type ReportSubject =
  | { kind: 'Member'; memberId: string }
  | { kind: 'Photo'; photoId: string }
  | { kind: 'Message'; messageId: string };

export type NewReport = ReportSubject & {
  reason: ReportReason;
  text: string;
};

/** Blocking and reporting. Two people of whom one has blocked the other do not find each other any more. */
export abstract class SafetyApi {
  /** A member and a photo can only be reported while the signed-in user can see them, so not after a block. */
  abstract report(report: NewReport): Observable<void>;
  abstract block(memberId: string): Observable<void>;
  abstract unblock(memberId: string): Observable<void>;
}
