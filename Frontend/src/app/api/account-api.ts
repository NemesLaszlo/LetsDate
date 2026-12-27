import { Observable } from 'rxjs';
import {
  Credentials,
  ProfileDetails,
  Provider,
  Registration,
  Setup,
  SignedInUser,
  SignInOptions,
} from './models';

export abstract class AccountApi {
  abstract options(): Observable<SignInOptions>;
  /** The signed-in user, or null. */
  abstract me(): Observable<SignedInUser | null>;
  abstract signIn(credentials: Credentials): Observable<SignedInUser>;
  /** The provider signs in on its own page: the browser leaves the application and comes back to `returnUrl`. */
  abstract signInWith(provider: Provider, returnUrl: string): Observable<SignedInUser>;
  abstract register(registration: Registration): Observable<SignedInUser>;
  abstract setUp(setup: Setup): Observable<SignedInUser>;
  abstract completeProfile(details: ProfileDetails): Observable<SignedInUser>;
  abstract signOut(): Observable<void>;
  /** Deletes the own account for good, with everything that belongs to it, and ends the session. */
  abstract deleteAccount(password: string): Observable<void>;
}
