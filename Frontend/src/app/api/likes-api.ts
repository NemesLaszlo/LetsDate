import { Observable } from 'rxjs';
import { MemberSummary } from './members-api';
import { Page } from './page';

/** Whom the signed-in user likes, who likes them, and where both is true. */
export type LikeList = 'liked' | 'liked-by' | 'mutual';

export abstract class LikesApi {
  abstract list(list: LikeList, page: number): Observable<Page<MemberSummary>>;
  /** `mutual`: the member likes the signed-in user too. */
  abstract like(memberId: string): Observable<{ mutual: boolean }>;
  abstract unlike(memberId: string): Observable<void>;
}
