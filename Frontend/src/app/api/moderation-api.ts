import { Observable } from 'rxjs';
import { Page } from './page';
import { PhotoSize } from './photos-api';

/** What is waiting for the moderators. */
export interface OpenWork {
  pendingPhotos: number;
  /** Null for somebody who may only review photos. */
  openReports: number | null;
}

export interface PhotoToReview {
  id: string;
  memberId: string;
  knownAs: string;
}

export abstract class ModerationApi {
  abstract openWork(): Observable<OpenWork>;
  /** The first photos that wait for a review. When these are done, asking again brings the next ones. */
  abstract waitingPhotos(): Observable<Page<PhotoToReview>>;
  /** Other members do not see the photo yet, so it has another address than theirs. */
  abstract photoUrl(id: string, size: PhotoSize): string;
  abstract approvePhoto(id: string): Observable<void>;
  /** The member reads the reason beside the photo. */
  abstract rejectPhoto(id: string, reason: string): Observable<void>;
}
