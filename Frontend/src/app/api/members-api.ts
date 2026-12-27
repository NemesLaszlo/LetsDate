import { Observable } from 'rxjs';
import { LikeList, Member, MemberQuery, MemberSummary, Page } from './models';

export abstract class MembersApi {
  abstract search(query: MemberQuery): Observable<Page<MemberSummary>>;
  abstract get(id: string): Observable<Member>;
  abstract likes(list: LikeList, page: number): Observable<Page<MemberSummary>>;
  abstract setLiked(id: string, liked: boolean): Observable<void>;
  abstract unblock(id: string): Observable<void>;
}
