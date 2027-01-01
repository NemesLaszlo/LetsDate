import { Observable } from 'rxjs';
import type { LikeList } from './generated';
import { MemberSummary } from './members-api';
import { Page } from './page';

export type { LikeList };

export abstract class LikesApi {
  /** `Liked`: whom the signed-in user likes. `LikedBy`: who likes them. `Mutual`: where both is true. */
  abstract list(list: LikeList, page: number): Observable<Page<MemberSummary>>;
  /** `mutual`: the member likes the signed-in user too. */
  abstract like(memberId: string): Observable<{ mutual: boolean }>;
  abstract unlike(memberId: string): Observable<void>;
}
