import { Observable } from 'rxjs';
import { Page, PhotoToReview, Role, UserAccount, UserQuery } from './models';

export abstract class AdminApi {
  abstract users(query: UserQuery): Observable<Page<UserAccount>>;
  abstract setRoles(userId: string, roles: Role[]): Observable<void>;
  abstract photosToReview(): Observable<PhotoToReview[]>;
  abstract reviewPhoto(id: string, approved: boolean): Observable<void>;
}
