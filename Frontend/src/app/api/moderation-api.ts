import { Observable } from 'rxjs';

/** What is waiting for the moderators. */
export interface OpenWork {
  pendingPhotos: number;
  /** 0 for somebody who may only review photos. */
  openReports: number;
}

export interface PhotoToReview {
  id: string;
  url: string;
  memberId: string;
  knownAs: string;
}

export abstract class ModerationApi {
  abstract openWork(): Observable<OpenWork>;
  abstract photos(): Observable<PhotoToReview[]>;
  abstract reviewPhoto(id: string, approved: boolean): Observable<void>;
}
