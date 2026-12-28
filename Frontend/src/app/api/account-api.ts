import { Observable } from 'rxjs';

// Nothing in this file knows what the application is about, so that another one can use it as it is.

export type SignInProvider = 'microsoft' | 'google';
export type SignInMethod = 'local' | SignInProvider;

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
  /** A provider does not always tell it. */
  email: string | null;
  displayName: string;
  photoUrl: string | null;
  /** Everything the user may do, with what each permission includes already in it. */
  permissions: string[];
  /** False while the application's own fields are missing: for the first administrator, and after a login with a provider. */
  profileComplete: boolean;
}

export interface Credentials {
  userName: string;
  password: string;
}

export interface NewAccount extends Credentials {
  email: string;
}

/** The fields that the application adds to an account. The account code only passes them on. */
export type OwnFields = object;

export abstract class AccountApi {
  abstract options(): Observable<SignInOptions>;
  /** The signed-in user, or null. */
  abstract me(): Observable<SignedInUser | null>;
  abstract signIn(credentials: Credentials): Observable<SignedInUser>;
  /** The browser leaves the page for that of the provider, and comes back to `returnUrl`. */
  abstract startSignIn(provider: SignInProvider, returnUrl: string): void;
  abstract register(account: NewAccount, ownFields: OwnFields): Observable<SignedInUser>;
  /** Creates the first administrator and signs in with it. */
  abstract setUp(account: NewAccount): Observable<SignedInUser>;
  abstract completeProfile(ownFields: OwnFields): Observable<SignedInUser>;
  abstract signOut(): Observable<void>;
  /** Deletes the own account for good, with everything that belongs to it, and ends the session. */
  abstract deleteAccount(password: string): Observable<void>;
}
