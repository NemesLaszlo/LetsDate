import { Observable } from 'rxjs';
import type { InterestDto, OwnAnswerDto, PhotoState } from './generated';
import { Member, MemberFacts } from './members-api';

export type { PhotoState };

/** What the signed-in user changes about themselves with one button. The server takes all of it or nothing. */
export interface ProfileDetails {
  /** That of the profile which the page shows. The server refuses an older one with the code `ProfileChanged`. */
  revision: number;
  /** The name that others see. */
  knownAs: string;
  city: string;
  /** The two letters of ISO 3166-1. */
  country: string;
  aboutMe: string;
  facts: MemberFacts;
}

export interface OwnPhoto {
  id: string;
  state: PhotoState;
  /** What the moderator wrote, for a rejected photo. */
  rejectReason: string | null;
}

/** The own profile, with the photos that nobody else can see yet, and with the ids that a change needs. */
export interface OwnMember extends Omit<
  Member,
  'answers' | 'interests' | 'photos' | 'likedByMe' | 'likesMe'
> {
  answers: readonly OwnAnswerDto[];
  interests: readonly InterestDto[];
  /** Another number after a moderator has cleared the texts, so that a page that is still open does not bring them back. */
  revision: number;
  /** In the order of the member. The first approved one is the main photo. */
  photos: readonly OwnPhoto[];
}

/** The profile of the signed-in user. */
export abstract class ProfileApi {
  abstract get(): Observable<OwnMember>;
  /** Returns the profile as it is now. */
  abstract save(details: ProfileDetails): Observable<OwnMember>;
  /** Needs the ids of all photos. */
  abstract orderPhotos(ids: readonly string[]): Observable<void>;
  abstract deletePhoto(id: string): Observable<void>;
}
