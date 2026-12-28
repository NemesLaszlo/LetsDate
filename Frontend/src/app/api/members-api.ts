import { Observable } from 'rxjs';
import type { Gender } from '../dating/dating-details';
import { Page } from './page';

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
  online: boolean;
  lastActiveAt: Date;
  /** The signed-in user likes this member. */
  likedByMe: boolean;
}

export type Education = 'HighSchool' | 'Vocational' | 'Bachelor' | 'Master' | 'Doctorate' | 'Other';
export type LookingFor = 'LongTerm' | 'ShortTerm' | 'Friendship' | 'NotSure';
export type Habit = 'Never' | 'Sometimes' | 'Often';
export type Children = 'Have' | 'WantSomeday' | 'DoNotWant' | 'NotSure';
export type Pets = 'Dog' | 'Cat' | 'Both' | 'Other' | 'None';

/** The short facts of a profile. What the member did not fill in, or the administrators switched off, is missing or null. */
export interface MemberFacts {
  heightCm?: number | null;
  work?: string | null;
  education?: Education | null;
  lookingFor?: LookingFor | null;
  drinking?: Habit | null;
  smoking?: Habit | null;
  children?: Children | null;
  pets?: Pets | null;
  /** The two letters of ISO 639-1, such as "en". */
  languages?: readonly string[] | null;
}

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

export type MemberOrder = 'lastActive' | 'created';

/** Whom the list and Discover show. */
export interface MemberFilter {
  /** Without it, the server lists the other gender than that of the signed-in user. */
  gender?: Gender | 'all';
  minAge: number;
  maxAge: number;
}

export interface MemberQuery extends MemberFilter {
  orderBy: MemberOrder;
  page: number;
}

export abstract class MembersApi {
  abstract search(query: MemberQuery): Observable<Page<MemberSummary>>;
  abstract get(id: string): Observable<Member>;
}
