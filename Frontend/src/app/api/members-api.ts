import { Observable } from 'rxjs';
import type { Gender } from '../dating/dating-details';
import { Page } from './page';

/** A member in a list. The user name is not in here: people sign in with it, so other members do not see it. */
export interface MemberSummary {
  id: string;
  knownAs: string;
  age: number;
  city: string;
  country: string;
  photoUrl: string | null;
  online: boolean;
  lastActive: Date;
  /** The signed-in user likes this member. */
  liked: boolean;
}

export interface Photo {
  id: string;
  url: string;
  isMain: boolean;
  isApproved: boolean;
}

export interface Member extends MemberSummary {
  gender: Gender;
  created: Date;
  introduction: string;
  lookingFor: string;
  interests: string;
  photos: Photo[];
}

export type MemberOrder = 'lastActive' | 'created';

export interface MemberQuery {
  /** Without it, the server lists the other gender than that of the signed-in user. */
  gender?: Gender | 'all';
  minAge: number;
  maxAge: number;
  orderBy: MemberOrder;
  page: number;
}

export abstract class MembersApi {
  abstract search(query: MemberQuery): Observable<Page<MemberSummary>>;
  abstract get(id: string): Observable<Member>;
}
