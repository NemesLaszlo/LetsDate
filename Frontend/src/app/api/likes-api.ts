import { Observable } from 'rxjs';
import { MemberSummary } from './members-api';
import { Page } from './page';

/** Whom the signed-in user likes, who likes them, and where both is true. */
export type LikeList = 'liked' | 'liked-by' | 'mutual';

export abstract class LikesApi {
  abstract list(list: LikeList, page: number): Observable<Page<MemberSummary>>;
  abstract setLiked(memberId: string, liked: boolean): Observable<void>;
}
