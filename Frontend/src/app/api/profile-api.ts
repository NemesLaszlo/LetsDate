import { Observable } from 'rxjs';
import { Member } from './members-api';

/** What the signed-in user writes about themselves. */
export interface ProfileTexts {
  introduction: string;
  lookingFor: string;
  interests: string;
  city: string;
  country: string;
}

/** The profile of the signed-in user. */
export abstract class ProfileApi {
  abstract get(): Observable<Member>;
  abstract save(texts: ProfileTexts): Observable<void>;
  abstract setMainPhoto(id: string): Observable<void>;
  abstract deletePhoto(id: string): Observable<void>;
}
