/** What the pages work with. The generated API client is mapped to these types in the classes of `api/`. */

export type Gender = 'female' | 'male';
export type Role = 'Member' | 'Moderator' | 'Admin';

export type Provider = 'microsoft' | 'google';
export type SignInMethod = 'local' | Provider;

/** What the server offers to somebody who is not signed in. */
export interface SignInOptions {
  methods: SignInMethod[];
  registrationOpen: boolean;
  /** There is no administrator yet. Until then, the sign-in page only offers to create the first one. */
  setupNeeded: boolean;
}

export interface SignedInUser {
  id: string;
  userName: string;
  email: string;
  knownAs: string;
  photoUrl: string | null;
  roles: Role[];
  /** False after the first login with a provider, until the profile fields are filled in. */
  profileComplete: boolean;
}

export interface Credentials {
  userName: string;
  password: string;
}

/** The fields that every member has, and that a provider does not know. */
export interface ProfileDetails {
  knownAs: string;
  birthDate: Date | null;
  gender: Gender | '';
  city: string;
  country: string;
}

export interface Registration extends Credentials {
  email: string;
  details: ProfileDetails;
}

/** The first administrator. */
export interface Setup extends Credentials {
  email: string;
}

export interface Page<T> {
  items: T[];
  /** The first page is 1. */
  page: number;
  pageSize: number;
  total: number;
}

export interface MemberSummary {
  id: string;
  userName: string;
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

export interface Member extends MemberSummary {
  gender: Gender;
  created: Date;
  introduction: string;
  lookingFor: string;
  interests: string;
  photos: Photo[];
}

export interface Photo {
  id: string;
  url: string;
  isMain: boolean;
  isApproved: boolean;
}

export type MemberOrder = 'lastActive' | 'created';

export interface MemberQuery {
  gender: Gender | 'all';
  minAge: number;
  maxAge: number;
  orderBy: MemberOrder;
  page: number;
}

export type LikeList = 'liked' | 'liked-by';

export interface ProfileTexts {
  introduction: string;
  lookingFor: string;
  interests: string;
  city: string;
  country: string;
}

export type ConversationFilter = 'inbox' | 'unread' | 'outbox';

export interface Conversation {
  id: string;
  knownAs: string;
  /** Null also when the conversation is closed. */
  photoUrl: string | null;
  online: boolean;
  lastText: string;
  lastAt: Date;
  lastIsMine: boolean;
  unread: number;
}

export type MessageState = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';

export interface Message {
  /** Given by the browser, so that sending again never stores a message twice. */
  id: string;
  mine: boolean;
  text: string;
  sentAt: Date;
  state: MessageState;
}

/**
 * Whether the signed-in user can write in a conversation. `closed` stands for every reason that is not their own block: the
 * other one blocked them, is suspended or has no active account. Which one it is must not be told.
 */
export type Writing = 'open' | 'blocked-by-me' | 'closed';

/** An open conversation. */
export interface Thread {
  id: string;
  memberId: string;
  knownAs: string;
  photoUrl: string | null;
  online: boolean;
  lastActive: Date;
  writing: Writing;
  /** Oldest first. */
  messages: Message[];
}

export interface UserQuery {
  search: string;
  page: number;
}

export interface UserAccount {
  id: string;
  userName: string;
  knownAs: string;
  photoUrl: string | null;
  roles: Role[];
}

export interface PhotoToReview {
  id: string;
  url: string;
  memberId: string;
  knownAs: string;
}
