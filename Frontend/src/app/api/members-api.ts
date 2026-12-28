import { Observable } from 'rxjs';
import type { Gender, LookingFor, MemberFactsDto, MemberOrder } from './generated';
import { Page } from './page';

export type { Gender, LookingFor, MemberOrder };

/** A member in a list. The user name is not in here: people sign in with it, so other members do not see it. */
export interface MemberSummary {
  id: string;
  knownAs: string;
  age: number;
  /** Empty after a moderator has cleared it. */
  city: string;
  /** The two letters of ISO 3166-1, such as "HU" (see shared/country). */
  country: string;
  /** Null without an approved photo. `PhotosApi.url` has the address. */
  mainPhotoId: string | null;
  /** Whether somebody is there at this moment, only `Presence` in core/ knows. */
  lastActiveAt: Date;
  /** The signed-in user likes this member. */
  likedByMe: boolean;
}

/** The short facts of a profile. What the member did not fill in, or the administrators switched off, is missing or null. */
export type MemberFacts = MemberFactsDto;

export interface MemberAnswer {
  question: string;
  answer: string;
}

export interface MemberPhoto {
  id: string;
}

export interface Member extends MemberSummary {
  gender: Gender;
  aboutMe: string;
  facts: MemberFacts;
  /** In the order of the member, up to three. */
  answers: readonly MemberAnswer[];
  interests: readonly string[];
  /** The approved ones in the order of the member. The first is the main photo. */
  photos: readonly MemberPhoto[];
  createdAt: Date;
  /** This member likes the signed-in user. */
  likesMe: boolean;
}

/** Whom the list and Discover show. */
export interface MemberFilter {
  /** The two letters, or `anyCountry`. Without it, the server lists people from the country of the signed-in user. */
  country?: string;
  /** Without it, the server lists the other gender than that of the signed-in user. */
  gender?: Gender | 'all';
  minAge: number;
  maxAge: number;
  lookingFor?: LookingFor;
  /** The ids of up to five. A member with any of them fits. */
  interests: readonly string[];
}

export interface MemberQuery extends MemberFilter {
  orderBy: MemberOrder;
  page: number;
}

export abstract class MembersApi {
  abstract search(query: MemberQuery): Observable<Page<MemberSummary>>;
  abstract get(id: string): Observable<Member>;
}
