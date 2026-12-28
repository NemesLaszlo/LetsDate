import { Observable } from 'rxjs';
import { Member } from './members-api';

/** What the signed-in user can change about themselves. */
export interface ProfileTexts {
  aboutMe: string;
  city: string;
  country: string;
}

export type PhotoState = 'Pending' | 'Approved' | 'Rejected';

export interface OwnPhoto {
  id: string;
  state: PhotoState;
  /** What the moderator wrote, for a rejected photo. */
  rejectReason: string | null;
}

/** The own profile, with the photos that nobody else can see yet. */
export interface OwnMember extends Omit<Member, 'photos'> {
  photos: readonly OwnPhoto[];
}

/** The profile of the signed-in user. */
export abstract class ProfileApi {
  abstract get(): Observable<OwnMember>;
  abstract save(texts: ProfileTexts): Observable<void>;
  abstract setMainPhoto(id: string): Observable<void>;
  abstract deletePhoto(id: string): Observable<void>;
}
