import { Observable } from 'rxjs';
import { Member, ProfileTexts } from './models';

/** The profile of the signed-in user. */
export abstract class ProfileApi {
  abstract get(): Observable<Member>;
  abstract save(texts: ProfileTexts): Observable<void>;
  abstract setMainPhoto(id: string): Observable<void>;
  abstract deletePhoto(id: string): Observable<void>;
}
